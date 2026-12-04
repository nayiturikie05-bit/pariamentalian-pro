export type Language = 'en' | 'fr' | 'rw';

export type ParliamentaryRole =
  | 'speaker'
  | 'deputy_speaker'
  | 'mp'
  | 'senator'
  | 'committee_chair'
  | 'committee_member'
  | 'clerk'
  | 'legal_advisor'
  | 'researcher'
  | 'admin'
  | 'super_admin'
  | 'public_citizen';

export type WorkspaceSection =
  | 'dashboard'
  | 'legislation'
  | 'sessions_voting'
  | 'committees_constituency'
  | 'ai_assistant'
  | 'library_comms'
  | 'finance_security'
  | 'reports_admin'
  | 'public_portal';

export interface Parliament {
  id: number;
  code: string;
  name: string;
  country: string;
  chamberType: string;
  licenseTier: string;
  seatCount: number;
  languages: string;
  isActive: boolean;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: ParliamentaryRole;
  parliamentId: number | null;
  chamber: string;
  constituency: string;
  partyOrAffiliation: string;
  bio: string;
  avatarUrl: string;
  mfaVerified: boolean;
}

export interface Bill {
  id: number;
  parliamentId: number;
  billCode: string;
  title: string;
  summary: string;
  fullText: string;
  category: string;
  stage: 'draft' | 'committee_review' | 'second_reading' | 'voting' | 'passed' | 'enacted';
  sponsorName: string;
  committeeId: number | null;
  isConfidential: boolean;
  aiReviewedByHuman: boolean;
  amendmentCount: number;
  createdAt?: string;
}

export interface BillAmendment {
  id: number;
  billId: number;
  clauseRef: string;
  proposedText: string;
  rationale: string;
  authorName: string;
  status: string;
  createdAt?: string;
}

export interface ParliamentarySession {
  id: number;
  parliamentId: number;
  title: string;
  chamber: string;
  sessionDate: string;
  startTime: string;
  status: 'scheduled' | 'live' | 'concluded';
  quorumRequired: number;
  attendeesPresent: number;
  agenda: string;
  minutes: string;
  presidingOfficer: string;
  isPublic: boolean;
}

export interface SessionAttendance {
  id: number;
  sessionId: number;
  userUid: string;
  memberName: string;
  memberRole: string;
  status: string;
  checkedInAt?: string;
}

export interface VoteSession {
  id: number;
  parliamentId: number;
  billId: number | null;
  sessionId: number | null;
  motionTitle: string;
  description: string;
  votingRule: 'simple_majority' | 'two_thirds_supermajority';
  status: 'open' | 'closed';
  isPublic: boolean;
  createdAt?: string;
}

export interface VoteCast {
  id: number;
  voteSessionId: number;
  voterUid: string;
  voterName: string;
  voterRole: string;
  choice: 'yes' | 'no' | 'abstain';
  castHash: string;
  castAt?: string;
}

export interface Committee {
  id: number;
  parliamentId: number;
  name: string;
  mandate: string;
  chairperson: string;
  memberCount: number;
  nextHearingDate: string;
  activeInvestigations: number;
  recommendationsCount: number;
  implementationRate: number;
  isPublic: boolean;
}

export interface ConstituencyCase {
  id: number;
  parliamentId: number;
  ticketCode: string;
  district: string;
  province: string;
  citizenName: string;
  category: string;
  subject: string;
  details: string;
  assignedMp: string;
  status: string;
  responseNotes: string;
  isPublicPetition: boolean;
  supportSignatures: number;
  createdAt?: string;
}

export interface ParliamentaryMessage {
  id: number;
  parliamentId: number;
  senderName: string;
  senderRole: string;
  recipientGroup: string;
  subject: string;
  body: string;
  priority: 'standard' | 'official_announcement' | 'emergency';
  createdAt?: string;
}

export interface LibraryDocument {
  id: number;
  parliamentId: number;
  docCode: string;
  title: string;
  docType: string;
  year: number;
  language: string;
  excerpt: string;
  content: string;
  isConfidential: boolean;
}

export interface FinancialRecord {
  id: number;
  parliamentId: number;
  refCode: string;
  category: string;
  description: string;
  department: string;
  amountRwf: number;
  status: 'pending_approval' | 'approved' | 'disbursed';
  requestedBy: string;
  approvedBy: string;
}

export interface AuditLog {
  id: number;
  parliamentId: number | null;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceRef: string;
  integrityHash: string;
  createdAt?: string;
}

export interface WorkspaceState {
  user: UserProfile;
  parliaments: Parliament[];
  activeParliament: Parliament | null;
  bills: Bill[];
  amendments: BillAmendment[];
  sessions: ParliamentarySession[];
  attendance: SessionAttendance[];
  voteSessions: VoteSession[];
  voteCasts: VoteCast[];
  committees: Committee[];
  constituencyCases: ConstituencyCase[];
  messages: ParliamentaryMessage[];
  libraryDocuments: LibraryDocument[];
  financialRecords: FinancialRecord[];
  auditLogs: AuditLog[];
}

export const ROLE_LABELS: Record<ParliamentaryRole, { en: string; fr: string; rw: string }> = {
  speaker: {
    en: 'Speaker of Parliament',
    fr: 'Président du Parlement',
    rw: 'Perezida w’Inteko Ishinga Amategeko',
  },
  deputy_speaker: {
    en: 'Deputy Speaker',
    fr: 'Vice-Président',
    rw: 'Visi Perezida w’Inteko',
  },
  mp: {
    en: 'Member of Parliament (MP)',
    fr: 'Député',
    rw: 'Umudepite',
  },
  senator: {
    en: 'Senator',
    fr: 'Sénateur',
    rw: 'Umusenateri',
  },
  committee_chair: {
    en: 'Committee Chairperson',
    fr: 'Président de Commission',
    rw: 'Perezida wa Komisiyo',
  },
  committee_member: {
    en: 'Committee Member',
    fr: 'Membre de Commission',
    rw: 'Umugize wa Komisiyo',
  },
  clerk: {
    en: 'Parliamentary Clerk',
    fr: 'Greffier Parlementaire',
    rw: 'Umunyamabanga Mukuru w’Inteko',
  },
  legal_advisor: {
    en: 'Legal Advisor',
    fr: 'Conseiller Juridique',
    rw: 'Umujyanama mu by’Amategeko',
  },
  researcher: {
    en: 'Legislative Researcher',
    fr: 'Chercheur Législatif',
    rw: 'Umushakashatsi mu by’Amategeko',
  },
  admin: {
    en: 'Parliamentary Administrator',
    fr: 'Administrateur Parlementaire',
    rw: 'Umuyobozi w’Ubutegetsi bw’Inteko',
  },
  super_admin: {
    en: 'Platform Super Administrator',
    fr: 'Super Administrateur SaaS',
    rw: 'Umuyobozi Mukuru wa Sisitemu',
  },
  public_citizen: {
    en: 'Public Citizen Access',
    fr: 'Accès Citoyen Public',
    rw: 'Umuturage / Umugenzuzi Rusange',
  },
};
