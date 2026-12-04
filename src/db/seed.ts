import crypto from 'crypto';
import { count } from 'drizzle-orm';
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
  sessions,
  voteCasts,
  voteSessions,
} from './schema.ts';

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, 24);
}

export async function ensureSeedData(): Promise<void> {
  try {
    const [{ total }] = await db.select({ total: count() }).from(parliaments);
    if (Number(total) > 0) {
      return;
    }

    const insertedParliaments = await db
      .insert(parliaments)
      .values([
        {
          code: 'RWA-PARL',
          name: 'Parliament of the Republic of Rwanda',
          country: 'Rwanda',
          chamberType: 'Bicameral (Chamber of Deputies & Senate)',
          licenseTier: 'Sovereign National Enterprise',
          seatCount: 106,
          languages: 'EN,FR,RW',
          isActive: true,
        },
        {
          code: 'EALA-REG',
          name: 'East African Legislative Assembly',
          country: 'Regional (EAC)',
          chamberType: 'Unicameral Regional Assembly',
          licenseTier: 'Regional Multilateral License',
          seatCount: 63,
          languages: 'EN,FR,SW',
          isActive: true,
        },
        {
          code: 'INT-CONF',
          name: 'Commonwealth Legislative Demo Chamber',
          country: 'International',
          chamberType: 'Bicameral Reference Assembly',
          licenseTier: 'Institutional Sandbox',
          seatCount: 120,
          languages: 'EN,FR',
          isActive: true,
        },
      ])
      .returning();

    const rwaId = insertedParliaments[0].id;
    const ealaId = insertedParliaments[1].id;

    const insertedCommittees = await db
      .insert(committees)
      .values([
        {
          parliamentId: rwaId,
          name: 'Committee on National Budget & Patrimony',
          mandate: 'Scrutinizes the national finance law, public expenditure audits, and fiscal sustainability.',
          chairperson: 'Hon. Mukamana Jeanne d’Arc',
          memberCount: 13,
          nextHearingDate: '2026-11-24',
          activeInvestigations: 3,
          recommendationsCount: 14,
          implementationRate: 86,
          isPublic: true,
        },
        {
          parliamentId: rwaId,
          name: 'Committee on Political Affairs & Gender',
          mandate: 'Reviews constitutional governance, decentralization, and gender equality legislation.',
          chairperson: 'Hon. Habimana Jean Claude',
          memberCount: 11,
          nextHearingDate: '2026-11-26',
          activeInvestigations: 2,
          recommendationsCount: 11,
          implementationRate: 91,
          isPublic: true,
        },
        {
          parliamentId: rwaId,
          name: 'Committee on Economy, Trade & Digital Transformation',
          mandate: 'Oversees ICT infrastructure, AI governance, regional trade corridors, and innovation policy.',
          chairperson: 'Hon. Uwimana Claire',
          memberCount: 12,
          nextHearingDate: '2026-11-28',
          activeInvestigations: 4,
          recommendationsCount: 9,
          implementationRate: 78,
          isPublic: true,
        },
        {
          parliamentId: rwaId,
          name: 'Senatorial Standing Committee on Foreign Affairs & Security',
          mandate: 'Evaluates treaties, bilateral agreements, and sovereign security oversight.',
          chairperson: 'Sen. Rugamba Emmanuel',
          memberCount: 9,
          nextHearingDate: '2026-12-02',
          activeInvestigations: 2,
          recommendationsCount: 7,
          implementationRate: 84,
          isPublic: false,
        },
        {
          parliamentId: ealaId,
          name: 'EALA Committee on Regional Affairs & Conflict Resolution',
          mandate: 'Promotes East African integration protocols and cross-border legislative harmonization.',
          chairperson: 'Hon. Nkurunziza Patrick',
          memberCount: 15,
          nextHearingDate: '2026-12-04',
          activeInvestigations: 2,
          recommendationsCount: 10,
          implementationRate: 72,
          isPublic: true,
        },
      ])
      .returning();

    const budgetCommId = insertedCommittees[0].id;
    const digitalCommId = insertedCommittees[2].id;
    const securityCommId = insertedCommittees[3].id;

    const insertedBills = await db
      .insert(bills)
      .values([
        {
          parliamentId: rwaId,
          billCode: 'LAW-2026-041',
          title: 'Organic Law Governing Artificial Intelligence & Public Digital Infrastructure',
          summary: 'Establishes sovereign data residency, algorithmic transparency in public institutions, and safety standards for automated public service systems.',
          fullText:
            'Article 1: Purpose. This Organic Law establishes the governance framework for Artificial Intelligence systems deployed within public administration in the Republic of Rwanda.\n\nArticle 4: Human Oversight. Any automated decision affecting citizen rights, public procurement, or parliamentary proceedings must undergo verified human-official review prior to taking legal effect.\n\nArticle 9: Multilingual Accessibility. Public AI services shall provide equitable access in Kinyarwanda, English, and French.',
          category: 'Digital & Constitutional Governance',
          stage: 'voting',
          sponsorName: 'Hon. Uwimana Claire',
          committeeId: digitalCommId,
          isConfidential: false,
          aiReviewedByHuman: true,
          amendmentCount: 2,
        },
        {
          parliamentId: rwaId,
          billCode: 'LAW-2026-044',
          title: 'National Green Climate Resilience & Rural Electrification Finance Bill',
          summary: 'Allocates multi-year green bond guarantees for district micro-grids, clean agricultural irrigation, and wetland conservation.',
          fullText:
            'Article 1: Scope. Authorizes the Ministry of Finance and Economic Planning to ring-fence 18.5 billion RWF annually for district-level solar micro-grid expansion.\n\nArticle 6: Parliamentary Reporting. Quarterly disbursement metrics shall be tabled before the Committee on National Budget & Patrimony.',
          category: 'Finance & Environment',
          stage: 'second_reading',
          sponsorName: 'Hon. Mukamana Jeanne d’Arc',
          committeeId: budgetCommId,
          isConfidential: false,
          aiReviewedByHuman: true,
          amendmentCount: 1,
        },
        {
          parliamentId: rwaId,
          billCode: 'LAW-2026-049',
          title: 'Bill Amending the Public Procurement Transparency & E-Bidding Code',
          summary: 'Mandates open beneficial ownership disclosure and real-time audit trail publication for municipal and ministerial tenders.',
          fullText:
            'Article 2: Mandatory Disclosure. All procurement awards exceeding 50,000,000 RWF shall publish beneficial ownership records within 72 hours of contract signature.',
          category: 'Public Administration',
          stage: 'committee_review',
          sponsorName: 'Hon. Habimana Jean Claude',
          committeeId: budgetCommId,
          isConfidential: false,
          aiReviewedByHuman: false,
          amendmentCount: 0,
        },
        {
          parliamentId: rwaId,
          billCode: 'SEC-2026-012',
          title: 'Classified Defense & Critical Infrastructure Cyber-Resilience Protocol',
          summary: 'Restricted legislative instrument governing national cyber-defense coordination across critical telecommunications and energy nodes.',
          fullText:
            'RESTRICTED SESSION BRIEF: Governs incident escalation timelines between the National Cyber Security Authority and Senate Oversight.',
          category: 'National Security',
          stage: 'committee_review',
          sponsorName: 'Sen. Rugamba Emmanuel',
          committeeId: securityCommId,
          isConfidential: true,
          aiReviewedByHuman: true,
          amendmentCount: 0,
        },
        {
          parliamentId: rwaId,
          billCode: 'LAW-2026-032',
          title: 'Law Establishing Regional Cross-Border Digital Trade Corridors',
          summary: 'Harmonizes customs e-signatures, digital invoicing, and agricultural cold-chain transit permits across partner states.',
          fullText:
            'Article 1: Mutual Recognition. Electronic signatures certified under national PKI standards carry full evidentiary weight at all border posts.',
          category: 'Trade & Regional Integration',
          stage: 'enacted',
          sponsorName: 'Hon. Uwimana Claire',
          committeeId: digitalCommId,
          isConfidential: false,
          aiReviewedByHuman: true,
          amendmentCount: 1,
        },
      ])
      .returning();

    await db.insert(billAmendments).values([
      {
        billId: insertedBills[0].id,
        clauseRef: 'Article 4, Clause 2',
        proposedText:
          'Public AI briefings generated for parliamentary committees shall display an explicit human verification signature and source citation ledger before entering official Hansard records.',
        rationale: 'Strengthens institutional accountability and prevents unverified automated text in legislative history.',
        authorName: 'Hon. Mukamana Jeanne d’Arc',
        status: 'adopted',
      },
      {
        billId: insertedBills[0].id,
        clauseRef: 'Article 9, Clause 1',
        proposedText:
          'All statutory notices and citizen consultation summaries must be published simultaneously in Kinyarwanda, English, and French within 48 hours.',
        rationale: 'Ensures linguistic parity across all provinces and international partners.',
        authorName: 'Sen. Rugamba Emmanuel',
        status: 'pending',
      },
      {
        billId: insertedBills[1].id,
        clauseRef: 'Article 6, Clause 3',
        proposedText:
          'District councils shall submit beneficiary household counts alongside quarterly solar micro-grid disbursement reports.',
        rationale: 'Connects budget execution directly to measurable rural electrification impact.',
        authorName: 'Hon. Habimana Jean Claude',
        status: 'pending',
      },
    ]);

    const insertedSessions = await db
      .insert(sessions)
      .values([
        {
          parliamentId: rwaId,
          title: 'Plenary Sitting No. 14 — Third Ordinary Session 2026',
          chamber: 'Chamber of Deputies',
          sessionDate: '2026-11-19',
          startTime: '10:00 CAT',
          status: 'live',
          quorumRequired: 54,
          attendeesPresent: 68,
          agenda:
            '1. Roll Call & Quorum Verification\n2. Final Debate & Electronic Vote on LAW-2026-041 (AI & Public Digital Infrastructure)\n3. Second Reading Report on Green Climate Resilience Finance Bill\n4. Oral Questions to the Minister of ICT & Innovation',
          minutes:
            'Sitting called to order by the Rt. Hon. Speaker at 10:00 CAT. Quorum confirmed at 68 of 80 Deputies present. Committee Chair Uwimana Claire presented the consolidated report on LAW-2026-041.',
          presidingOfficer: 'Rt. Hon. Speaker Mukabalisa',
          isPublic: true,
        },
        {
          parliamentId: rwaId,
          title: 'Joint Bicameral Sitting — National Budget Execution Review',
          chamber: 'Joint Parliament (Deputies & Senate)',
          sessionDate: '2026-11-25',
          startTime: '14:00 CAT',
          status: 'scheduled',
          quorumRequired: 70,
          attendeesPresent: 0,
          agenda:
            '1. Presentation of Q3 Fiscal & Debt Sustainability Audit\n2. Committee Recommendations on Green Micro-Grid Financing\n3. Adoption of Joint Resolution on District Accountability',
          minutes: 'Agenda circulated to all 106 members.',
          presidingOfficer: 'Rt. Hon. Speaker & Senate President',
          isPublic: true,
        },
        {
          parliamentId: rwaId,
          title: 'Plenary Sitting No. 13 — Regional Trade Ratification',
          chamber: 'Chamber of Deputies',
          sessionDate: '2026-11-12',
          startTime: '09:30 CAT',
          status: 'concluded',
          quorumRequired: 54,
          attendeesPresent: 74,
          agenda:
            '1. Final Vote on LAW-2026-032 (Cross-Border Digital Trade Corridors)\n2. Adoption of Committee on Political Affairs Report',
          minutes:
            'LAW-2026-032 adopted with 71 Yes, 1 No, 2 Abstentions. Forwarded for Presidential promulgation.',
          presidingOfficer: 'Deputy Speaker Uwimana',
          isPublic: true,
        },
      ])
      .returning();

    const insertedVotes = await db
      .insert(voteSessions)
      .values([
        {
          parliamentId: rwaId,
          billId: insertedBills[0].id,
          sessionId: insertedSessions[0].id,
          motionTitle: 'Final Passage: LAW-2026-041 (AI & Public Digital Infrastructure)',
          description:
            'Adopt the Organic Law Governing Artificial Intelligence & Public Digital Infrastructure including Clause 4 human-oversight safeguards.',
          votingRule: 'two_thirds_supermajority',
          status: 'open',
          isPublic: true,
        },
        {
          parliamentId: rwaId,
          billId: insertedBills[1].id,
          sessionId: insertedSessions[0].id,
          motionTitle: 'Motion to Advance LAW-2026-044 to Final Reading',
          description:
            'Approve Committee amendments on rural electrification disbursement reporting and schedule final floor vote.',
          votingRule: 'simple_majority',
          status: 'open',
          isPublic: true,
        },
        {
          parliamentId: rwaId,
          billId: insertedBills[4].id,
          sessionId: insertedSessions[2].id,
          motionTitle: 'Enactment Vote: LAW-2026-032 (Regional Cross-Border Digital Trade)',
          description: 'Final plenary vote on harmonizing regional electronic signatures and customs transit.',
          votingRule: 'simple_majority',
          status: 'closed',
          isPublic: true,
          closedAt: new Date('2026-11-12T12:15:00Z'),
        },
      ])
      .returning();

    await db.insert(voteCasts).values([
      {
        voteSessionId: insertedVotes[0].id,
        voterUid: 'seed-mp-01',
        voterName: 'Hon. Uwimana Claire',
        voterRole: 'committee_chair',
        choice: 'yes',
        castHash: sha256('vote-0-seed-mp-01-yes'),
      },
      {
        voteSessionId: insertedVotes[0].id,
        voterUid: 'seed-mp-02',
        voterName: 'Hon. Mukamana Jeanne d’Arc',
        voterRole: 'committee_chair',
        choice: 'yes',
        castHash: sha256('vote-0-seed-mp-02-yes'),
      },
      {
        voteSessionId: insertedVotes[0].id,
        voterUid: 'seed-mp-03',
        voterName: 'Hon. Habimana Jean Claude',
        voterRole: 'mp',
        choice: 'yes',
        castHash: sha256('vote-0-seed-mp-03-yes'),
      },
      {
        voteSessionId: insertedVotes[0].id,
        voterUid: 'seed-mp-04',
        voterName: 'Hon. Ndayisenga Olivier',
        voterRole: 'mp',
        choice: 'abstain',
        castHash: sha256('vote-0-seed-mp-04-abstain'),
      },
      {
        voteSessionId: insertedVotes[2].id,
        voterUid: 'seed-mp-01',
        voterName: 'Hon. Uwimana Claire',
        voterRole: 'committee_chair',
        choice: 'yes',
        castHash: sha256('vote-2-seed-mp-01-yes'),
      },
      {
        voteSessionId: insertedVotes[2].id,
        voterUid: 'seed-mp-02',
        voterName: 'Hon. Mukamana Jeanne d’Arc',
        voterRole: 'committee_chair',
        choice: 'yes',
        castHash: sha256('vote-2-seed-mp-02-yes'),
      },
      {
        voteSessionId: insertedVotes[2].id,
        voterUid: 'seed-mp-05',
        voterName: 'Hon. Karangwa Bosco',
        voterRole: 'mp',
        choice: 'no',
        castHash: sha256('vote-2-seed-mp-05-no'),
      },
    ]);

    await db.insert(constituencyCases).values([
      {
        parliamentId: rwaId,
        ticketCode: 'PET-2026-108',
        district: 'Musanze',
        province: 'Northern Province',
        citizenName: 'Niyonsenga Jean Paul',
        category: 'petition',
        subject: 'Expansion of Cold-Storage Cooperative Facilities for Irish Potato Farmers',
        details:
          'Signed by 412 cooperative members requesting parliamentary budget allocation for solar-powered cold storage along the Musanze–Rubavu corridor.',
        assignedMp: 'Hon. Habimana Jean Claude',
        status: 'under_review',
        responseNotes: 'Referred to Committee on Economy & Trade for FY2027 budget hearing.',
        isPublicPetition: true,
        supportSignatures: 412,
      },
      {
        parliamentId: rwaId,
        ticketCode: 'CON-2026-219',
        district: 'Gasabo',
        province: 'Kigali City',
        citizenName: 'Umutesi Aline',
        category: 'development_request',
        subject: 'Safe Pedestrian Bridges & Street Lighting Near Kimironko School Zone',
        details: 'Community consultation petition requesting transport safety infrastructure funding.',
        assignedMp: 'Hon. Uwimana Claire',
        status: 'consultation_scheduled',
        responseNotes: 'Public consultation town hall scheduled for 2026-11-27 at Gasabo District Hall.',
        isPublicPetition: true,
        supportSignatures: 289,
      },
      {
        parliamentId: rwaId,
        ticketCode: 'CON-2026-224',
        district: 'Huye',
        province: 'Southern Province',
        citizenName: 'Dr. Bizimana Théogène',
        category: 'concern',
        subject: 'Rural Clinic Fiber Broadband Redundancy',
        details: 'Requesting oversight follow-up on regional health center connectivity SLAs.',
        assignedMp: 'Hon. Mukamana Jeanne d’Arc',
        status: 'resolved',
        responseNotes: 'Ministry of ICT confirmed backup LTE-to-fiber cutover completed on 2026-11-10.',
        isPublicPetition: false,
        supportSignatures: 1,
      },
    ]);

    await db.insert(messages).values([
      {
        parliamentId: rwaId,
        senderName: 'Office of the Clerk of Parliament',
        senderRole: 'clerk',
        recipientGroup: 'All Members (Deputies & Senators)',
        subject: 'Order Paper & Electronic Voting Authentication Notice — Sitting No. 14',
        body: 'Honorable Members are reminded to complete biometric/MFA session verification 15 minutes prior to the 10:00 CAT plenary roll call on LAW-2026-041.',
        priority: 'official_announcement',
      },
      {
        parliamentId: rwaId,
        senderName: 'Committee on National Budget',
        senderRole: 'committee_chair',
        recipientGroup: 'Budget & Finance Members',
        subject: 'Pre-Hearing Briefing Pack: Green Climate Resilience Finance Bill',
        body: 'Updated fiscal annex and Kinyarwanda/French summary briefs have been uploaded to the Parliamentary Library for review.',
        priority: 'standard',
      },
      {
        parliamentId: rwaId,
        senderName: 'Parliamentary Security Operations',
        senderRole: 'admin',
        recipientGroup: 'Presiding Officers & Clerks',
        subject: 'Mandatory Quarterly Audit Log Integrity Verification',
        body: 'Automated tamper-evident log verification completed across all electronic voting terminals with zero anomalies.',
        priority: 'emergency',
      },
    ]);

    await db.insert(libraryDocuments).values([
      {
        parliamentId: rwaId,
        docCode: 'CONST-RWA-2015',
        title: 'Constitution of the Republic of Rwanda (Revised 2015, Consolidated 2023)',
        docType: 'constitution',
        year: 2023,
        language: 'EN/FR/RW',
        excerpt: 'Supreme fundamental law establishing the Chamber of Deputies, the Senate, legislative initiative, and citizen rights.',
        content:
          'Article 64: Legislative power is vested in Parliament consisting of two Chambers: the Chamber of Deputies and the Senate. Every Member of Parliament represents the whole Nation and not just those who elected or nominated him or her.',
        isConfidential: false,
      },
      {
        parliamentId: rwaId,
        docCode: 'HANSARD-2026-013',
        title: 'Official Hansard Verbatim Record — Plenary Sitting No. 13',
        docType: 'hansard',
        year: 2026,
        language: 'EN/FR/RW',
        excerpt: 'Complete verbatim proceedings of the debate and passage of LAW-2026-032 on Regional Cross-Border Digital Trade.',
        content:
          'Rt. Hon. Speaker: The floor is open for final declarations on the Regional Cross-Border Digital Trade Corridors Bill. Vote tally confirmed: 71 Yes, 1 No, 2 Abstain.',
        isConfidential: false,
      },
      {
        parliamentId: rwaId,
        docCode: 'RES-AI-2026-07',
        title: 'Parliamentary Research Service Brief: Sovereign AI Governance in East Africa',
        docType: 'research_brief',
        year: 2026,
        language: 'EN/FR',
        excerpt: 'Comparative legal analysis of AI transparency, data localization, and human-in-the-loop mandates for public institutions.',
        content:
          'Comparative review covering Rwanda Vision 2050 digital governance milestones, African Union AI Continental Strategy principles, and parliamentary oversight safeguards.',
        isConfidential: false,
      },
      {
        parliamentId: rwaId,
        docCode: 'SEC-MEMO-2026-02',
        title: 'Confidential Legal Counsel Opinion: Critical Infrastructure Cyber Protocol',
        docType: 'committee_report',
        year: 2026,
        language: 'EN',
        excerpt: 'Restricted constitutional compatibility assessment prepared for the Senate Standing Committee on Security.',
        content: 'Restricted legal memorandum assessing emergency telecommunications continuity mandates.',
        isConfidential: true,
      },
    ]);

    await db.insert(financialRecords).values([
      {
        parliamentId: rwaId,
        refCode: 'FIN-2026-881',
        category: 'operational_budget',
        description: 'Q4 Plenary Chamber Simultaneous Interpretation (EN/FR/RW) Operations',
        department: 'Directorate of Parliamentary Services',
        amountRwf: 24500000,
        status: 'approved',
        requestedBy: 'Director of Hansard & Translation',
        approvedBy: 'Clerk General',
      },
      {
        parliamentId: rwaId,
        refCode: 'FIN-2026-894',
        category: 'travel_authorization',
        description: 'EALA & Pan-African Parliament Delegation Travel — Arusha Legislative Summit',
        department: 'International Parliamentary Relations',
        amountRwf: 8750000,
        status: 'pending_approval',
        requestedBy: 'Hon. Uwimana Claire',
        approvedBy: '',
      },
      {
        parliamentId: rwaId,
        refCode: 'FIN-2026-902',
        category: 'procurement',
        description: 'Encrypted Biometric Voting Tablet Hardware Maintenance Contract',
        department: 'ICT & Cybersecurity Directorate',
        amountRwf: 16200000,
        status: 'disbursed',
        requestedBy: 'Chief Information Security Officer',
        approvedBy: 'Parliamentary Administrator',
      },
      {
        parliamentId: rwaId,
        refCode: 'FIN-2026-909',
        category: 'official_allowance',
        description: 'Constituency Outreach & Public Consultation Field Allowances (Northern Province)',
        department: 'MP Constituency Support Unit',
        amountRwf: 6400000,
        status: 'approved',
        requestedBy: 'Hon. Habimana Jean Claude',
        approvedBy: 'Clerk General',
      },
    ]);

    await db.insert(auditLogs).values([
      {
        parliamentId: rwaId,
        actorUid: 'system-seed',
        actorEmail: 'security@parliament.gov.rw',
        actorRole: 'admin',
        action: 'CHAMBER_VOTE_TERMINAL_INTEGRITY_VERIFIED',
        resourceType: 'vote_session',
        resourceRef: 'LAW-2026-041',
        integrityHash: sha256('audit-1-LAW-2026-041'),
      },
      {
        parliamentId: rwaId,
        actorUid: 'seed-mp-01',
        actorEmail: 'c.uwimana@parliament.gov.rw',
        actorRole: 'committee_chair',
        action: 'HUMAN_OFFICIAL_REVIEW_SIGNED',
        resourceType: 'bill',
        resourceRef: 'LAW-2026-041',
        integrityHash: sha256('audit-2-human-review'),
      },
      {
        parliamentId: rwaId,
        actorUid: 'system-clerk',
        actorEmail: 'clerk@parliament.gov.rw',
        actorRole: 'clerk',
        action: 'PLENARY_QUORUM_CERTIFIED',
        resourceType: 'session',
        resourceRef: 'SITTING-14-2026',
        integrityHash: sha256('audit-3-quorum'),
      },
    ]);
  } catch (error) {
    console.error('Seed error:', error);
    throw new Error('Failed to initialize parliamentary seed data.', { cause: error });
  }
}
