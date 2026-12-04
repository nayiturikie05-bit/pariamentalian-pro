import crypto from 'crypto';
import { desc, eq, and } from 'drizzle-orm';
import { db } from './index.ts';
import {
  auditLogs,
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
} from './schema.ts';

export function makeIntegrityHash(payload: string): string {
  return crypto
    .createHash('sha256')
    .update(`${payload}:${Date.now()}`)
    .digest('hex')
    .slice(0, 24);
}

export async function getOrCreateUser(uid: string, email: string, fullName: string) {
  try {
    const allParliaments = await db.select().from(parliaments).orderBy(parliaments.id);
    const defaultParliamentId = allParliaments[0]?.id ?? null;

    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({ email, fullName: existing[0].fullName || fullName })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        fullName: fullName || email.split('@')[0],
        role: 'speaker',
        parliamentId: defaultParliamentId,
        chamber: 'Chamber of Deputies',
        constituency: 'Kigali City',
        partyOrAffiliation: 'National Legislative Coalition',
        bio: 'Authorized parliamentary account verified via institutional SSO.',
        mfaVerified: false,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database error in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user profile.', { cause: error });
  }
}

export async function logAuditEvent(params: {
  parliamentId: number | null;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceRef: string;
}) {
  try {
    const hash = makeIntegrityHash(
      `${params.actorUid}:${params.action}:${params.resourceType}:${params.resourceRef}`
    );
    await db.insert(auditLogs).values({
      parliamentId: params.parliamentId,
      actorUid: params.actorUid,
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: params.action,
      resourceType: params.resourceType,
      resourceRef: params.resourceRef,
      integrityHash: hash,
    });
  } catch (error) {
    console.error('Audit log insert failed:', error);
  }
}

export async function getWorkspaceData(userRole: string, parliamentId?: number) {
  try {
    const allParliaments = await db.select().from(parliaments).orderBy(parliaments.id);
    const activeParliamentId = parliamentId || allParliaments[0]?.id;
    if (!activeParliamentId) {
      return {
        parliaments: [],
        activeParliament: null,
        bills: [],
        amendments: [],
        sessions: [],
        attendance: [],
        voteSessions: [],
        voteCasts: [],
        committees: [],
        constituencyCases: [],
        messages: [],
        libraryDocuments: [],
        financialRecords: [],
        auditLogs: [],
      };
    }

    const activeParliament = allParliaments.find((p) => p.id === activeParliamentId) ?? allParliaments[0];
    const canSeeConfidential = ['speaker', 'deputy_speaker', 'senator', 'clerk', 'legal_advisor', 'admin', 'super_admin'].includes(
      userRole
    );
    const canSeeFinance = ['speaker', 'deputy_speaker', 'clerk', 'admin', 'super_admin', 'committee_chair'].includes(
      userRole
    );
    const canSeeAudit = ['speaker', 'clerk', 'admin', 'super_admin', 'legal_advisor'].includes(userRole);

    const [
      rawBills,
      rawAmendments,
      rawSessions,
      rawAttendance,
      rawVotes,
      rawVoteCasts,
      rawCommittees,
      rawConstituency,
      rawMessages,
      rawLibrary,
      rawFinance,
      rawAudit,
    ] = await Promise.all([
      db.select().from(bills).where(eq(bills.parliamentId, activeParliamentId)).orderBy(desc(bills.id)),
      db.select().from(billAmendments).orderBy(desc(billAmendments.id)),
      db.select().from(sessions).where(eq(sessions.parliamentId, activeParliamentId)).orderBy(desc(sessions.id)),
      db.select().from(sessionAttendance).orderBy(desc(sessionAttendance.id)),
      db.select().from(voteSessions).where(eq(voteSessions.parliamentId, activeParliamentId)).orderBy(desc(voteSessions.id)),
      db.select().from(voteCasts).orderBy(desc(voteCasts.id)),
      db.select().from(committees).where(eq(committees.parliamentId, activeParliamentId)).orderBy(committees.id),
      db.select().from(constituencyCases).where(eq(constituencyCases.parliamentId, activeParliamentId)).orderBy(desc(constituencyCases.id)),
      db.select().from(messages).where(eq(messages.parliamentId, activeParliamentId)).orderBy(desc(messages.id)),
      db.select().from(libraryDocuments).where(eq(libraryDocuments.parliamentId, activeParliamentId)).orderBy(desc(libraryDocuments.id)),
      canSeeFinance
        ? db.select().from(financialRecords).where(eq(financialRecords.parliamentId, activeParliamentId)).orderBy(desc(financialRecords.id))
        : Promise.resolve([]),
      canSeeAudit
        ? db.select().from(auditLogs).where(eq(auditLogs.parliamentId, activeParliamentId)).orderBy(desc(auditLogs.id)).limit(40)
        : Promise.resolve([]),
    ]);

    const filteredBills = canSeeConfidential ? rawBills : rawBills.filter((b) => !b.isConfidential);
    const filteredLibrary = canSeeConfidential ? rawLibrary : rawLibrary.filter((d) => !d.isConfidential);
    const filteredCommittees = canSeeConfidential ? rawCommittees : rawCommittees.filter((c) => c.isPublic);
    const filteredMessages = userRole === 'public_citizen' ? [] : rawMessages;

    return {
      parliaments: allParliaments,
      activeParliament,
      bills: filteredBills,
      amendments: rawAmendments,
      sessions: rawSessions,
      attendance: rawAttendance,
      voteSessions: rawVotes,
      voteCasts: rawVoteCasts,
      committees: filteredCommittees,
      constituencyCases: rawConstituency,
      messages: filteredMessages,
      libraryDocuments: filteredLibrary,
      financialRecords: rawFinance,
      auditLogs: rawAudit,
    };
  } catch (error) {
    console.error('Database query error in getWorkspaceData:', error);
    throw new Error('Failed to load parliamentary workspace records.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query error in getUserByUid:', error);
    throw new Error('Failed to verify user record.', { cause: error });
  }
}

export async function findRelevantLibraryDocs(parliamentId: number, query: string, allowConfidential: boolean) {
  try {
    const docs = await db
      .select()
      .from(libraryDocuments)
      .where(
        allowConfidential
          ? eq(libraryDocuments.parliamentId, parliamentId)
          : and(eq(libraryDocuments.parliamentId, parliamentId), eq(libraryDocuments.isConfidential, false))
      );

    const terms = query
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 2);

    if (terms.length === 0) return docs.slice(0, 3);

    const scored = docs
      .map((doc) => {
        const hay = `${doc.title} ${doc.excerpt} ${doc.content} ${doc.docCode}`.toLowerCase();
        const score = terms.reduce((acc, term) => acc + (hay.includes(term) ? 1 : 0), 0);
        return { doc, score };
      })
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 3).map((s) => s.doc);
  } catch (error) {
    console.error('Database query error in findRelevantLibraryDocs:', error);
    throw new Error('Failed to search parliamentary library.', { cause: error });
  }
}
