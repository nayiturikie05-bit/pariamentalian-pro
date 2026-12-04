export interface PublicMemberProfile {
  name: string;
  roleTitle: string;
  chamber: string;
  constituency: string;
  committee: string;
  attendanceRate: string;
  image: string;
}

export const CHAMBER_HERO_IMAGE = '/src/assets/images/parliament_chamber_hero_1795059268847.jpg';
export const PARLIAMENT_EMBLEM_IMAGE = '/src/assets/images/parliament_emblem_1795059266515.jpg';

export const PUBLIC_MEMBER_PROFILES: PublicMemberProfile[] = [
  {
    name: 'Rt. Hon. Speaker Mukabalisa',
    roleTitle: 'Speaker of the Chamber of Deputies',
    chamber: 'Chamber of Deputies · Kigali',
    constituency: 'National Leadership',
    committee: 'Bureau of Parliament',
    attendanceRate: '98.4%',
    image: '/src/assets/images/speaker_portrait_1795059266898.jpg',
  },
  {
    name: 'Hon. Uwimana Claire',
    roleTitle: 'Chairperson, Economy & Digital Transformation',
    chamber: 'Chamber of Deputies',
    constituency: 'Gasabo District · Kigali City',
    committee: 'Economy, Trade & Digital Transformation',
    attendanceRate: '96.1%',
    image: '/src/assets/images/mp_portrait_one_1795059267473.jpg',
  },
  {
    name: 'Sen. Rugamba Emmanuel',
    roleTitle: 'Senior Senator & Standing Committee Chair',
    chamber: 'Senate of Rwanda',
    constituency: 'Northern Province',
    committee: 'Foreign Affairs & Sovereign Oversight',
    attendanceRate: '97.2%',
    image: '/src/assets/images/senator_portrait_1795059267147.jpg',
  },
];

export const PUBLIC_DEFAULT_BILLS = [
  {
    billCode: 'LAW-2026-041',
    title: 'Organic Law Governing Artificial Intelligence & Public Digital Infrastructure',
    category: 'Digital & Constitutional Governance',
    stage: 'voting',
    sponsorName: 'Hon. Uwimana Claire',
    summary:
      'Establishes sovereign data residency, human-official oversight requirements, and trilingual citizen accessibility for public digital systems.',
  },
  {
    billCode: 'LAW-2026-044',
    title: 'National Green Climate Resilience & Rural Electrification Finance Bill',
    category: 'Finance & Environment',
    stage: 'second_reading',
    sponsorName: 'Hon. Mukamana Jeanne d’Arc',
    summary:
      'Allocates 18.5 billion RWF annually in green bond guarantees for district solar micro-grids and agricultural cold-chain irrigation.',
  },
  {
    billCode: 'LAW-2026-032',
    title: 'Law Establishing Regional Cross-Border Digital Trade Corridors',
    category: 'Trade & Regional Integration',
    stage: 'enacted',
    sponsorName: 'Hon. Uwimana Claire',
    summary:
      'Harmonizes customs electronic signatures and digital invoicing across East African Community transit corridors.',
  },
];

export const PUBLIC_DEFAULT_VOTES = [
  {
    motionTitle: 'Enactment Vote: LAW-2026-032 (Regional Cross-Border Digital Trade)',
    chamber: 'Chamber of Deputies',
    date: '2026-11-12',
    yes: 71,
    no: 1,
    abstain: 2,
    outcome: 'Adopted',
  },
  {
    motionTitle: 'Final Passage: LAW-2026-041 (AI & Public Digital Infrastructure)',
    chamber: 'Chamber of Deputies',
    date: '2026-11-19',
    yes: 3,
    no: 0,
    abstain: 1,
    outcome: 'Open Session',
  },
];

export const PUBLIC_DEFAULT_PETITIONS = [
  {
    ticketCode: 'PET-2026-108',
    district: 'Musanze · Northern Province',
    subject: 'Expansion of Cold-Storage Cooperative Facilities for Irish Potato Farmers',
    signatures: 412,
    status: 'Referred to Economy & Trade Committee',
  },
  {
    ticketCode: 'CON-2026-219',
    district: 'Gasabo · Kigali City',
    subject: 'Safe Pedestrian Bridges & Street Lighting Near Kimironko School Zone',
    signatures: 289,
    status: 'Public Consultation Scheduled (2026-11-27)',
  },
];
