import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const parliaments = pgTable('parliaments', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  country: text('country').notNull(),
  chamberType: text('chamber_type').notNull(),
  licenseTier: text('license_tier').notNull(),
  seatCount: integer('seat_count').notNull().default(80),
  languages: text('languages').notNull().default('EN,FR,RW'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  role: text('role').notNull().default('mp'),
  parliamentId: integer('parliament_id').references(() => parliaments.id),
  chamber: text('chamber').notNull().default('Chamber of Deputies'),
  constituency: text('constituency').notNull().default('Kigali City'),
  partyOrAffiliation: text('party_or_affiliation').notNull().default('Independent Coalition'),
  bio: text('bio').notNull().default(''),
  avatarUrl: text('avatar_url').notNull().default(''),
  mfaVerified: boolean('mfa_verified').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const committees = pgTable('committees', {
  id: serial('id').primaryKey(),
  parliamentId: integer('parliament_id').references(() => parliaments.id).notNull(),
  name: text('name').notNull(),
  mandate: text('mandate').notNull(),
  chairperson: text('chairperson').notNull(),
  memberCount: integer('member_count').notNull().default(11),
  nextHearingDate: text('next_hearing_date').notNull(),
  activeInvestigations: integer('active_investigations').notNull().default(2),
  recommendationsCount: integer('recommendations_count').notNull().default(8),
  implementationRate: integer('implementation_rate').notNull().default(78),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const bills = pgTable('bills', {
  id: serial('id').primaryKey(),
  parliamentId: integer('parliament_id').references(() => parliaments.id).notNull(),
  billCode: text('bill_code').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  fullText: text('full_text').notNull(),
  category: text('category').notNull(),
  stage: text('stage').notNull().default('draft'),
  sponsorName: text('sponsor_name').notNull(),
  committeeId: integer('committee_id').references(() => committees.id),
  isConfidential: boolean('is_confidential').notNull().default(false),
  aiReviewedByHuman: boolean('ai_reviewed_by_human').notNull().default(false),
  amendmentCount: integer('amendment_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const billAmendments = pgTable('bill_amendments', {
  id: serial('id').primaryKey(),
  billId: integer('bill_id').references(() => bills.id).notNull(),
  clauseRef: text('clause_ref').notNull(),
  proposedText: text('proposed_text').notNull(),
  rationale: text('rationale').notNull(),
  authorName: text('author_name').notNull(),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  parliamentId: integer('parliament_id').references(() => parliaments.id).notNull(),
  title: text('title').notNull(),
  chamber: text('chamber').notNull(),
  sessionDate: text('session_date').notNull(),
  startTime: text('start_time').notNull(),
  status: text('status').notNull().default('scheduled'),
  quorumRequired: integer('quorum_required').notNull().default(54),
  attendeesPresent: integer('attendees_present').notNull().default(0),
  agenda: text('agenda').notNull(),
  minutes: text('minutes').notNull().default(''),
  presidingOfficer: text('presiding_officer').notNull(),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const sessionAttendance = pgTable(
  'session_attendance',
  {
    id: serial('id').primaryKey(),
    sessionId: integer('session_id').references(() => sessions.id).notNull(),
    userUid: text('user_uid').notNull(),
    memberName: text('member_name').notNull(),
    memberRole: text('member_role').notNull(),
    status: text('status').notNull().default('present'),
    checkedInAt: timestamp('checked_in_at').defaultNow(),
  },
  (table) => [uniqueIndex('session_attendance_unique_idx').on(table.sessionId, table.userUid)]
);

export const voteSessions = pgTable('vote_sessions', {
  id: serial('id').primaryKey(),
  parliamentId: integer('parliament_id').references(() => parliaments.id).notNull(),
  billId: integer('bill_id').references(() => bills.id),
  sessionId: integer('session_id').references(() => sessions.id),
  motionTitle: text('motion_title').notNull(),
  description: text('description').notNull(),
  votingRule: text('voting_rule').notNull().default('simple_majority'),
  status: text('status').notNull().default('open'),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
  closedAt: timestamp('closed_at'),
});

export const voteCasts = pgTable(
  'vote_casts',
  {
    id: serial('id').primaryKey(),
    voteSessionId: integer('vote_session_id').references(() => voteSessions.id).notNull(),
    voterUid: text('voter_uid').notNull(),
    voterName: text('voter_name').notNull(),
    voterRole: text('voter_role').notNull(),
    choice: text('choice').notNull(),
    castHash: text('cast_hash').notNull(),
    castAt: timestamp('cast_at').defaultNow(),
  },
  (table) => [uniqueIndex('vote_casts_unique_idx').on(table.voteSessionId, table.voterUid)]
);

export const constituencyCases = pgTable('constituency_cases', {
  id: serial('id').primaryKey(),
  parliamentId: integer('parliament_id').references(() => parliaments.id).notNull(),
  ticketCode: text('ticket_code').notNull(),
  district: text('district').notNull(),
  province: text('province').notNull(),
  citizenName: text('citizen_name').notNull(),
  category: text('category').notNull(),
  subject: text('subject').notNull(),
  details: text('details').notNull(),
  assignedMp: text('assigned_mp').notNull(),
  status: text('status').notNull().default('submitted'),
  responseNotes: text('response_notes').notNull().default(''),
  isPublicPetition: boolean('is_public_petition').notNull().default(false),
  supportSignatures: integer('support_signatures').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow(),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  parliamentId: integer('parliament_id').references(() => parliaments.id).notNull(),
  senderName: text('sender_name').notNull(),
  senderRole: text('sender_role').notNull(),
  recipientGroup: text('recipient_group').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  priority: text('priority').notNull().default('standard'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const libraryDocuments = pgTable('library_documents', {
  id: serial('id').primaryKey(),
  parliamentId: integer('parliament_id').references(() => parliaments.id).notNull(),
  docCode: text('doc_code').notNull(),
  title: text('title').notNull(),
  docType: text('doc_type').notNull(),
  year: integer('year').notNull(),
  language: text('language').notNull().default('EN/FR/RW'),
  excerpt: text('excerpt').notNull(),
  content: text('content').notNull(),
  isConfidential: boolean('is_confidential').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const financialRecords = pgTable('financial_records', {
  id: serial('id').primaryKey(),
  parliamentId: integer('parliament_id').references(() => parliaments.id).notNull(),
  refCode: text('ref_code').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  department: text('department').notNull(),
  amountRwf: integer('amount_rwf').notNull(),
  status: text('status').notNull().default('pending_approval'),
  requestedBy: text('requested_by').notNull(),
  approvedBy: text('approved_by').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  parliamentId: integer('parliament_id').references(() => parliaments.id),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  resourceType: text('resource_type').notNull(),
  resourceRef: text('resource_ref').notNull(),
  integrityHash: text('integrity_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
