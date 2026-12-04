import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, eq, sql } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  billAmendments,
  bills,
  committees,
  constituencyCases,
  financialRecords,
  libraryDocuments,
  messages,
  parliaments,
  sessionAttendance,
  sessions,
  users,
  voteCasts,
  voteSessions,
} from './src/db/schema.ts';
import { ensureSeedData } from './src/db/seed.ts';
import {
  findRelevantLibraryDocs,
  getOrCreateUser,
  getUserByUid,
  getWorkspaceData,
  logAuditEvent,
  makeIntegrityHash,
} from './src/db/queries.ts';
import { AuthRequest, requireAuth } from './src/middleware/auth.ts';
import { ai } from './src/lib/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'parliamentarian-pro', timestamp: new Date().toISOString() });
});

app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeedData();
    const uid = req.user!.uid;
    const email = req.user!.email || `${uid}@parliament.gov.rw`;
    const fullName = (req.user!.name as string) || email.split('@')[0];

    const user = await getOrCreateUser(uid, email, fullName);
    await logAuditEvent({
      parliamentId: user.parliamentId,
      actorUid: uid,
      actorEmail: email,
      actorRole: user.role,
      action: 'SESSION_AUTHENTICATED',
      resourceType: 'user_session',
      resourceRef: uid,
    });

    res.json({ user });
  } catch (error: unknown) {
    console.error('Auth sync error:', error);
    const message = error instanceof Error ? error.message : 'Failed to synchronize session';
    res.status(500).json({ error: message });
  }
});

app.post('/api/auth/mfa-verify', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { code } = req.body as { code?: string };
    if (!code || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit verification code.' });
    }

    const updated = await db
      .update(users)
      .set({ mfaVerified: true })
      .where(eq(users.uid, uid))
      .returning();

    if (!updated[0]) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    await logAuditEvent({
      parliamentId: updated[0].parliamentId,
      actorUid: uid,
      actorEmail: updated[0].email,
      actorRole: updated[0].role,
      action: 'MFA_VERIFICATION_COMPLETED',
      resourceType: 'security',
      resourceRef: uid,
    });

    res.json({ user: updated[0] });
  } catch (error: unknown) {
    console.error('MFA verify error:', error);
    res.status(500).json({ error: 'Failed to verify MFA token.' });
  }
});

app.patch('/api/auth/role', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { role, parliamentId } = req.body as { role?: string; parliamentId?: number };
    const allowedRoles = [
      'speaker',
      'deputy_speaker',
      'mp',
      'senator',
      'committee_chair',
      'committee_member',
      'clerk',
      'legal_advisor',
      'researcher',
      'admin',
      'super_admin',
      'public_citizen',
    ];

    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({ error: 'Unsupported parliamentary role.' });
    }

    const existing = await getUserByUid(uid);
    if (!existing) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    const updated = await db
      .update(users)
      .set({
        role: role ?? existing.role,
        parliamentId: parliamentId ?? existing.parliamentId,
      })
      .where(eq(users.uid, uid))
      .returning();

    await logAuditEvent({
      parliamentId: updated[0].parliamentId,
      actorUid: uid,
      actorEmail: updated[0].email,
      actorRole: updated[0].role,
      action: `ROLE_CONTEXT_UPDATED_${updated[0].role.toUpperCase()}`,
      resourceType: 'user_role',
      resourceRef: uid,
    });

    res.json({ user: updated[0] });
  } catch (error: unknown) {
    console.error('Role update error:', error);
    res.status(500).json({ error: 'Failed to update role context.' });
  }
});

app.get('/api/workspace/bootstrap', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeedData();
    const uid = req.user!.uid;
    const email = req.user!.email || `${uid}@parliament.gov.rw`;
    const fullName = (req.user!.name as string) || email.split('@')[0];
    const user = await getOrCreateUser(uid, email, fullName);

    const requestedParliamentId = req.query.parliamentId ? Number(req.query.parliamentId) : undefined;
    const workspace = await getWorkspaceData(user.role, requestedParliamentId || user.parliamentId || undefined);

    res.json({ user, ...workspace });
  } catch (error: unknown) {
    console.error('Workspace bootstrap error:', error);
    const message = error instanceof Error ? error.message : 'Failed to load parliamentary workspace.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/bills', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { parliamentId, billCode, title, summary, fullText, category, committeeId, isConfidential } = req.body;
    if (!title || !summary || !billCode) {
      return res.status(400).json({ error: 'Bill code, title, and summary are required.' });
    }

    const [created] = await db
      .insert(bills)
      .values({
        parliamentId: parliamentId || user.parliamentId!,
        billCode: String(billCode).trim(),
        title: String(title).trim(),
        summary: String(summary).trim(),
        fullText: String(fullText || summary).trim(),
        category: String(category || 'General Legislation'),
        stage: 'draft',
        sponsorName: user.fullName,
        committeeId: committeeId ? Number(committeeId) : null,
        isConfidential: Boolean(isConfidential),
        aiReviewedByHuman: false,
        amendmentCount: 0,
      })
      .returning();

    await logAuditEvent({
      parliamentId: created.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'BILL_DRAFTED',
      resourceType: 'bill',
      resourceRef: created.billCode,
    });

    res.status(201).json({ bill: created });
  } catch (error: unknown) {
    console.error('Create bill error:', error);
    res.status(500).json({ error: 'Failed to draft new bill.' });
  }
});

app.patch('/api/bills/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const billId = Number(req.params.id);
    const { stage, aiReviewedByHuman } = req.body as { stage?: string; aiReviewedByHuman?: boolean };

    const [existing] = await db.select().from(bills).where(eq(bills.id, billId)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Bill not found.' });

    const [updated] = await db
      .update(bills)
      .set({
        stage: stage ?? existing.stage,
        aiReviewedByHuman: aiReviewedByHuman ?? existing.aiReviewedByHuman,
        updatedAt: new Date(),
      })
      .where(eq(bills.id, billId))
      .returning();

    await logAuditEvent({
      parliamentId: updated.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: `BILL_STAGE_${updated.stage.toUpperCase()}`,
      resourceType: 'bill',
      resourceRef: updated.billCode,
    });

    res.json({ bill: updated });
  } catch (error: unknown) {
    console.error('Update bill error:', error);
    res.status(500).json({ error: 'Failed to update bill status.' });
  }
});

app.post('/api/bills/:id/amendments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const billId = Number(req.params.id);
    const { clauseRef, proposedText, rationale } = req.body;
    if (!clauseRef || !proposedText) {
      return res.status(400).json({ error: 'Clause reference and proposed text are required.' });
    }

    const [amendment] = await db
      .insert(billAmendments)
      .values({
        billId,
        clauseRef: String(clauseRef),
        proposedText: String(proposedText),
        rationale: String(rationale || 'Submitted during legislative review'),
        authorName: user.fullName,
        status: 'pending',
      })
      .returning();

    await db
      .update(bills)
      .set({ amendmentCount: sql`${bills.amendmentCount} + 1`, updatedAt: new Date() })
      .where(eq(bills.id, billId));

    await logAuditEvent({
      parliamentId: user.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'BILL_AMENDMENT_SUBMITTED',
      resourceType: 'bill_amendment',
      resourceRef: `BILL-${billId}:${clauseRef}`,
    });

    res.status(201).json({ amendment });
  } catch (error: unknown) {
    console.error('Create amendment error:', error);
    res.status(500).json({ error: 'Failed to submit amendment.' });
  }
});

app.post('/api/sessions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { parliamentId, title, chamber, sessionDate, startTime, quorumRequired, agenda } = req.body;
    if (!title || !sessionDate) {
      return res.status(400).json({ error: 'Session title and date are required.' });
    }

    const [created] = await db
      .insert(sessions)
      .values({
        parliamentId: parliamentId || user.parliamentId!,
        title: String(title),
        chamber: String(chamber || 'Chamber of Deputies'),
        sessionDate: String(sessionDate),
        startTime: String(startTime || '10:00 CAT'),
        status: 'scheduled',
        quorumRequired: Number(quorumRequired || 54),
        attendeesPresent: 0,
        agenda: String(agenda || 'Plenary Legislative Order'),
        minutes: '',
        presidingOfficer: user.fullName,
        isPublic: true,
      })
      .returning();

    await logAuditEvent({
      parliamentId: created.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'PLENARY_SESSION_SCHEDULED',
      resourceType: 'session',
      resourceRef: `SESSION-${created.id}`,
    });

    res.status(201).json({ session: created });
  } catch (error: unknown) {
    console.error('Create session error:', error);
    res.status(500).json({ error: 'Failed to schedule parliamentary session.' });
  }
});

app.post('/api/sessions/:id/attendance', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const sessionId = Number(req.params.id);
    const existing = await db
      .select()
      .from(sessionAttendance)
      .where(and(eq(sessionAttendance.sessionId, sessionId), eq(sessionAttendance.userUid, user.uid)))
      .limit(1);

    if (existing.length > 0) {
      return res.status(409).json({ error: 'Attendance already registered for this sitting.' });
    }

    const [record] = await db
      .insert(sessionAttendance)
      .values({
        sessionId,
        userUid: user.uid,
        memberName: user.fullName,
        memberRole: user.role,
        status: 'present',
      })
      .returning();

    await db
      .update(sessions)
      .set({ attendeesPresent: sql`${sessions.attendeesPresent} + 1` })
      .where(eq(sessions.id, sessionId));

    await logAuditEvent({
      parliamentId: user.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'DIGITAL_ATTENDANCE_REGISTERED',
      resourceType: 'session_attendance',
      resourceRef: `SESSION-${sessionId}`,
    });

    res.status(201).json({ attendance: record });
  } catch (error: unknown) {
    console.error('Attendance check-in error:', error);
    res.status(500).json({ error: 'Failed to record attendance.' });
  }
});

app.post('/api/votes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const allowedCreators = ['speaker', 'deputy_speaker', 'clerk', 'admin', 'super_admin'];
    if (!allowedCreators.includes(user.role)) {
      return res.status(403).json({ error: 'Only Presiding Officers or Clerks may open an electronic voting session.' });
    }

    const { parliamentId, motionTitle, description, votingRule, billId, sessionId } = req.body;
    if (!motionTitle) {
      return res.status(400).json({ error: 'Motion title is required.' });
    }

    const [created] = await db
      .insert(voteSessions)
      .values({
        parliamentId: parliamentId || user.parliamentId!,
        billId: billId ? Number(billId) : null,
        sessionId: sessionId ? Number(sessionId) : null,
        motionTitle: String(motionTitle),
        description: String(description || ''),
        votingRule: votingRule || 'simple_majority',
        status: 'open',
        isPublic: true,
      })
      .returning();

    await logAuditEvent({
      parliamentId: created.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ELECTRONIC_VOTE_OPENED',
      resourceType: 'vote_session',
      resourceRef: `VOTE-${created.id}`,
    });

    res.status(201).json({ voteSession: created });
  } catch (error: unknown) {
    console.error('Open vote error:', error);
    res.status(500).json({ error: 'Failed to open electronic voting session.' });
  }
});

app.post('/api/votes/:id/cast', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const eligibleVoters = ['speaker', 'deputy_speaker', 'mp', 'senator', 'committee_chair', 'committee_member'];
    if (!eligibleVoters.includes(user.role)) {
      return res.status(403).json({ error: 'Current role is not authorized to cast a legislative floor ballot.' });
    }

    const voteSessionId = Number(req.params.id);
    const { choice } = req.body as { choice?: string };
    if (!choice || !['yes', 'no', 'abstain'].includes(choice)) {
      return res.status(400).json({ error: 'Invalid ballot choice.' });
    }

    const [vs] = await db.select().from(voteSessions).where(eq(voteSessions.id, voteSessionId)).limit(1);
    if (!vs) return res.status(404).json({ error: 'Voting session not found.' });
    if (vs.status !== 'open') {
      return res.status(400).json({ error: 'This electronic voting session is already closed.' });
    }

    const existing = await db
      .select()
      .from(voteCasts)
      .where(and(eq(voteCasts.voteSessionId, voteSessionId), eq(voteCasts.voterUid, user.uid)))
      .limit(1);

    if (existing.length > 0) {
      return res.status(409).json({ error: 'Duplicate ballot blocked: You have already voted on this motion.' });
    }

    const castHash = makeIntegrityHash(`${voteSessionId}:${user.uid}:${choice}`);
    const [cast] = await db
      .insert(voteCasts)
      .values({
        voteSessionId,
        voterUid: user.uid,
        voterName: user.fullName,
        voterRole: user.role,
        choice,
        castHash,
      })
      .returning();

    await logAuditEvent({
      parliamentId: vs.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: `ELECTRONIC_BALLOT_CAST_${choice.toUpperCase()}`,
      resourceType: 'vote_cast',
      resourceRef: `VOTE-${voteSessionId}:${castHash}`,
    });

    res.status(201).json({ voteCast: cast });
  } catch (error: unknown) {
    console.error('Cast vote error:', error);
    res.status(500).json({ error: 'Failed to cast electronic ballot.' });
  }
});

app.patch('/api/votes/:id/close', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const voteSessionId = Number(req.params.id);
    const [updated] = await db
      .update(voteSessions)
      .set({ status: 'closed', closedAt: new Date() })
      .where(eq(voteSessions.id, voteSessionId))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Voting session not found.' });

    await logAuditEvent({
      parliamentId: updated.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ELECTRONIC_VOTE_CLOSED_AND_SEALED',
      resourceType: 'vote_session',
      resourceRef: `VOTE-${updated.id}`,
    });

    res.json({ voteSession: updated });
  } catch (error: unknown) {
    console.error('Close vote error:', error);
    res.status(500).json({ error: 'Failed to seal voting session.' });
  }
});

app.post('/api/committees', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { parliamentId, name, mandate, chairperson, memberCount, nextHearingDate, isPublic } = req.body;
    if (!name || !mandate) {
      return res.status(400).json({ error: 'Committee name and mandate are required.' });
    }

    const [created] = await db
      .insert(committees)
      .values({
        parliamentId: parliamentId || user.parliamentId!,
        name: String(name),
        mandate: String(mandate),
        chairperson: String(chairperson || user.fullName),
        memberCount: Number(memberCount || 11),
        nextHearingDate: String(nextHearingDate || '2026-12-05'),
        activeInvestigations: 1,
        recommendationsCount: 0,
        implementationRate: 100,
        isPublic: isPublic !== false,
      })
      .returning();

    await logAuditEvent({
      parliamentId: created.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'COMMITTEE_ESTABLISHED',
      resourceType: 'committee',
      resourceRef: created.name,
    });

    res.status(201).json({ committee: created });
  } catch (error: unknown) {
    console.error('Create committee error:', error);
    res.status(500).json({ error: 'Failed to create committee.' });
  }
});

app.post('/api/constituency', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { parliamentId, district, province, citizenName, category, subject, details, isPublicPetition } = req.body;
    if (!subject || !district) {
      return res.status(400).json({ error: 'Subject and district are required.' });
    }

    const ticketCode = `${isPublicPetition ? 'PET' : 'CON'}-2026-${Math.floor(300 + Math.random() * 699)}`;
    const [created] = await db
      .insert(constituencyCases)
      .values({
        parliamentId: parliamentId || user.parliamentId!,
        ticketCode,
        district: String(district),
        province: String(province || 'Kigali City'),
        citizenName: String(citizenName || user.fullName),
        category: String(category || 'concern'),
        subject: String(subject),
        details: String(details || ''),
        assignedMp: user.fullName,
        status: 'submitted',
        responseNotes: '',
        isPublicPetition: Boolean(isPublicPetition),
        supportSignatures: 1,
      })
      .returning();

    await logAuditEvent({
      parliamentId: created.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'CONSTITUENCY_CASE_REGISTERED',
      resourceType: 'constituency_case',
      resourceRef: created.ticketCode,
    });

    res.status(201).json({ constituencyCase: created });
  } catch (error: unknown) {
    console.error('Constituency error:', error);
    res.status(500).json({ error: 'Failed to register constituency record.' });
  }
});

app.patch('/api/constituency/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const id = Number(req.params.id);
    const { status, responseNotes, incrementSignature } = req.body;
    const [existing] = await db.select().from(constituencyCases).where(eq(constituencyCases.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Record not found.' });

    const [updated] = await db
      .update(constituencyCases)
      .set({
        status: status ?? existing.status,
        responseNotes: responseNotes ?? existing.responseNotes,
        supportSignatures: incrementSignature ? existing.supportSignatures + 1 : existing.supportSignatures,
      })
      .where(eq(constituencyCases.id, id))
      .returning();

    res.json({ constituencyCase: updated });
  } catch (error: unknown) {
    console.error('Update constituency error:', error);
    res.status(500).json({ error: 'Failed to update constituency case.' });
  }
});

app.post('/api/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { parliamentId, recipientGroup, subject, body, priority } = req.body;
    if (!subject || !body) {
      return res.status(400).json({ error: 'Subject and message body are required.' });
    }

    const [created] = await db
      .insert(messages)
      .values({
        parliamentId: parliamentId || user.parliamentId!,
        senderName: user.fullName,
        senderRole: user.role,
        recipientGroup: String(recipientGroup || 'All Members'),
        subject: String(subject),
        body: String(body),
        priority: String(priority || 'standard'),
      })
      .returning();

    await logAuditEvent({
      parliamentId: created.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: `COMMUNICATION_DISPATCHED_${created.priority.toUpperCase()}`,
      resourceType: 'message',
      resourceRef: `MSG-${created.id}`,
    });

    res.status(201).json({ message: created });
  } catch (error: unknown) {
    console.error('Create message error:', error);
    res.status(500).json({ error: 'Failed to send parliamentary dispatch.' });
  }
});

app.post('/api/library', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { parliamentId, docCode, title, docType, year, language, excerpt, content, isConfidential } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'Document title and content are required.' });
    }

    const [created] = await db
      .insert(libraryDocuments)
      .values({
        parliamentId: parliamentId || user.parliamentId!,
        docCode: String(docCode || `LIB-2026-${Math.floor(100 + Math.random() * 899)}`),
        title: String(title),
        docType: String(docType || 'research_brief'),
        year: Number(year || 2026),
        language: String(language || 'EN/FR/RW'),
        excerpt: String(excerpt || content.slice(0, 160)),
        content: String(content),
        isConfidential: Boolean(isConfidential),
      })
      .returning();

    res.status(201).json({ document: created });
  } catch (error: unknown) {
    console.error('Create library doc error:', error);
    res.status(500).json({ error: 'Failed to archive document.' });
  }
});

app.post('/api/finance', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { parliamentId, category, description, department, amountRwf } = req.body;
    if (!description || !amountRwf) {
      return res.status(400).json({ error: 'Description and amount are required.' });
    }

    const [created] = await db
      .insert(financialRecords)
      .values({
        parliamentId: parliamentId || user.parliamentId!,
        refCode: `FIN-2026-${Math.floor(910 + Math.random() * 89)}`,
        category: String(category || 'operational_budget'),
        description: String(description),
        department: String(department || 'Parliamentary Administration'),
        amountRwf: Number(amountRwf),
        status: 'pending_approval',
        requestedBy: user.fullName,
        approvedBy: '',
      })
      .returning();

    await logAuditEvent({
      parliamentId: created.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'FINANCIAL_REQUEST_SUBMITTED',
      resourceType: 'financial_record',
      resourceRef: created.refCode,
    });

    res.status(201).json({ record: created });
  } catch (error: unknown) {
    console.error('Create finance error:', error);
    res.status(500).json({ error: 'Failed to submit financial request.' });
  }
});

app.patch('/api/finance/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const id = Number(req.params.id);
    const { status } = req.body as { status: string };
    const [updated] = await db
      .update(financialRecords)
      .set({
        status,
        approvedBy: user.fullName,
      })
      .where(eq(financialRecords.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Financial record not found.' });

    await logAuditEvent({
      parliamentId: updated.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: `FINANCIAL_RECORD_${status.toUpperCase()}`,
      resourceType: 'financial_record',
      resourceRef: updated.refCode,
    });

    res.json({ record: updated });
  } catch (error: unknown) {
    console.error('Update finance error:', error);
    res.status(500).json({ error: 'Failed to update financial record.' });
  }
});

app.post('/api/parliaments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { code, name, country, chamberType, licenseTier, seatCount, languages } = req.body;
    if (!code || !name || !country) {
      return res.status(400).json({ error: 'Parliament code, name, and country are required.' });
    }

    const [created] = await db
      .insert(parliaments)
      .values({
        code: String(code).toUpperCase().trim(),
        name: String(name).trim(),
        country: String(country).trim(),
        chamberType: String(chamberType || 'Bicameral Parliament'),
        licenseTier: String(licenseTier || 'National Enterprise'),
        seatCount: Number(seatCount || 100),
        languages: String(languages || 'EN,FR'),
        isActive: true,
      })
      .returning();

    await logAuditEvent({
      parliamentId: created.id,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'PARLIAMENT_TENANT_PROVISIONED',
      resourceType: 'parliament',
      resourceRef: created.code,
    });

    res.status(201).json({ parliament: created });
  } catch (error: unknown) {
    console.error('Provision parliament error:', error);
    res.status(500).json({ error: 'Failed to provision parliament institution.' });
  }
});

app.post('/api/ai/assist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { taskType, targetLanguage, promptText, parliamentId, billContext } = req.body as {
      taskType: string;
      targetLanguage?: string;
      promptText: string;
      parliamentId?: number;
      billContext?: string;
    };

    if (!promptText || !promptText.trim()) {
      return res.status(400).json({ error: 'Please provide legislative text, a query, or drafting instructions.' });
    }

    const pId = parliamentId || user.parliamentId || 1;
    const allowConfidential = ['speaker', 'deputy_speaker', 'senator', 'clerk', 'legal_advisor', 'admin', 'super_admin'].includes(
      user.role
    );
    const retrievedDocs = await findRelevantLibraryDocs(pId, promptText, allowConfidential);
    const referenceContext = retrievedDocs
      .map((d) => `[${d.docCode}] ${d.title} (${d.year}): ${d.content}`)
      .join('\n\n');

    const systemInstruction = `You are the PARLIAMENTARIAN PRO AI Legislative Research & Governance Assistant supporting the Parliament of Rwanda and international legislatures.
Your output is an advisory draft for an authorized parliamentary official (current role: ${user.role}).
Rules:
1. Always cite matching reference document codes (e.g. [CONST-RWA-2015], [RES-AI-2026-07]) when grounding legal or institutional statements in the provided library context.
2. Maintain formal, impartial, constitutional parliamentary tone.
3. For translation requests, translate accurately into ${targetLanguage || 'English'} preserving legal terminology (English, French, Kinyarwanda).
4. Keep formatting crisp with clear numbered headings and concise bullet points.
5. Never claim your response is an enacted law; note clearly at the end that human official verification is required before official entry.`;

    const fullPrompt = `Task Mode: ${taskType}
Target Output Language: ${targetLanguage || 'English'}
${billContext ? `Selected Bill Context:\n${billContext}\n\n` : ''}Retrieved Parliamentary Library Sources:\n${referenceContext}\n\nOfficial Request:\n${promptText}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: fullPrompt,
      config: {
        systemInstruction,
      },
    });

    await logAuditEvent({
      parliamentId: pId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: `AI_ASSIST_${String(taskType).toUpperCase()}`,
      resourceType: 'ai_assistant',
      resourceRef: retrievedDocs.map((d) => d.docCode).join(',') || 'GENERAL',
    });

    res.json({
      text: response.text || '',
      sources: retrievedDocs.map((d) => ({ docCode: d.docCode, title: d.title, year: d.year })),
    });
  } catch (error: unknown) {
    console.error('Gemini AI assist error:', error);
    const message =
      error instanceof Error ? error.message : 'Unable to reach AI Parliamentary Assistant. Verify API key in Settings > Secrets.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/ai/approve-draft', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getUserByUid(req.user!.uid);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const { parliamentId, title, content, docType } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and reviewed content are required.' });
    }

    const docCode = `REV-2026-${Math.floor(100 + Math.random() * 899)}`;
    const [saved] = await db
      .insert(libraryDocuments)
      .values({
        parliamentId: parliamentId || user.parliamentId!,
        docCode,
        title: `${title} (Verified by ${user.fullName})`,
        docType: docType || 'research_brief',
        year: 2026,
        language: 'EN/FR/RW',
        excerpt: String(content).slice(0, 180),
        content: String(content),
        isConfidential: false,
      })
      .returning();

    await logAuditEvent({
      parliamentId: saved.parliamentId,
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'AI_DRAFT_HUMAN_VERIFIED_AND_ARCHIVED',
      resourceType: 'library_document',
      resourceRef: docCode,
    });

    res.status(201).json({ document: saved });
  } catch (error: unknown) {
    console.error('Approve AI draft error:', error);
    res.status(500).json({ error: 'Failed to verify and archive draft.' });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`PARLIAMENTARIAN PRO server running on http://0.0.0.0:${port}`);
  });
}

startServer();
