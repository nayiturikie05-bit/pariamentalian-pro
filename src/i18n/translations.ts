import { Language } from '../types/parliament.ts';

export const TRANSLATIONS: Record<
  Language,
  {
    brandTitle: string;
    subtitle: string;
    signInCta: string;
    openWorkspace: string;
    publicPortal: string;
    nav: {
      dashboard: string;
      legislation: string;
      sessionsVoting: string;
      committeesConstituency: string;
      aiAssistant: string;
      libraryComms: string;
      financeSecurity: string;
      reportsAdmin: string;
      publicPortal: string;
    };
    publicNav: {
      legislation: string;
      voting: string;
      members: string;
      petitions: string;
    };
    hero: {
      kicker: string;
      title: string;
      description: string;
      primaryCta: string;
      secondaryCta: string;
    };
    kpis: {
      activeBills: string;
      quorumPresent: string;
      committeesActive: string;
      citizenPetitions: string;
    };
    aiDisclaimer: string;
  }
> = {
  en: {
    brandTitle: 'PARLIAMENTARIAN PRO',
    subtitle: 'Digital Legislative Governance & Parliamentary Intelligence',
    signInCta: 'Member Sign In',
    openWorkspace: 'Enter Workspace',
    publicPortal: 'Public Portal',
    nav: {
      dashboard: 'Executive Overview',
      legislation: 'Legislation & Bills',
      sessionsVoting: 'Sessions & E-Voting',
      committeesConstituency: 'Committees & Citizens',
      aiAssistant: 'AI Legal Assistant',
      libraryComms: 'Library & Dispatches',
      financeSecurity: 'Finance & Security',
      reportsAdmin: 'Reports & Multi-Tenant',
      publicPortal: 'Transparency Portal',
    },
    publicNav: {
      legislation: 'Legislation',
      voting: 'Voting Records',
      members: 'Members',
      petitions: 'Petitions',
    },
    hero: {
      kicker: 'Republic of Rwanda & International Parliaments',
      title: 'Sovereign Digital Governance for Modern Legislatures',
      description:
        'Unifying legislative drafting, tamper-evident electronic voting, committee oversight, trilingual AI legal analysis, and citizen transparency in one enterprise parliamentary platform.',
      primaryCta: 'Sign In to Chamber Workspace',
      secondaryCta: 'Browse Published Bills',
    },
    kpis: {
      activeBills: 'Active Legislative Bills',
      quorumPresent: 'Sitting Quorum Attendance',
      committeesActive: 'Standing Committees',
      citizenPetitions: 'Citizen Petitions & Cases',
    },
    aiDisclaimer:
      'Advisory AI Output — Must be reviewed and signed by an authorized parliamentary official before entering official records.',
  },
  fr: {
    brandTitle: 'PARLIAMENTARIAN PRO',
    subtitle: 'Gouvernance Législative Numérique et Intelligence Parlementaire',
    signInCta: 'Connexion Membre',
    openWorkspace: 'Accéder à l’Espace',
    publicPortal: 'Portail Public',
    nav: {
      dashboard: 'Tableau Exécutif',
      legislation: 'Législation & Projets',
      sessionsVoting: 'Séances & Vote Électronique',
      committeesConstituency: 'Commissions & Citoyens',
      aiAssistant: 'Assistant Juridique IA',
      libraryComms: 'Bibliothèque & Dépêches',
      financeSecurity: 'Finances & Sécurité',
      reportsAdmin: 'Rapports & Institutions',
      publicPortal: 'Portail de Transparence',
    },
    publicNav: {
      legislation: 'Législation',
      voting: 'Votes Publics',
      members: 'Parlementaires',
      petitions: 'Pétitions',
    },
    hero: {
      kicker: 'République du Rwanda & Parlements Internationaux',
      title: 'Gouvernance Numérique Souveraine pour les Parlements Modernes',
      description:
        'Unifiant la rédaction législative, le vote électronique inviolable, le suivi des commissions, l’analyse juridique IA trilingue et la transparence citoyenne.',
      primaryCta: 'Connexion à l’Hémicycle',
      secondaryCta: 'Consulter les Lois Publiées',
    },
    kpis: {
      activeBills: 'Projets de Loi Actifs',
      quorumPresent: 'Quorum en Séance',
      committeesActive: 'Commissions Permanentes',
      citizenPetitions: 'Pétitions & Requêtes',
    },
    aiDisclaimer:
      'Contenu IA consultatif — Doit être vérifié et validé par un responsable parlementaire habilité avant archivage officiel.',
  },
  rw: {
    brandTitle: 'PARLIAMENTARIAN PRO',
    subtitle: 'Imiyoborere y’Inteko Ishinga Amategeko mu Ikoranabuhanga',
    signInCta: 'Injira nk’Umudepite',
    openWorkspace: 'Injira mu Biro by’Inteko',
    publicPortal: 'Umucyo ku Baturage',
    nav: {
      dashboard: 'Incamake y’Ibikorwa',
      legislation: 'Imishinga y’Amategeko',
      sessionsVoting: 'Inteko Rusange & Amatora',
      committeesConstituency: 'Amakomisiyo & Abaturage',
      aiAssistant: 'Umujyanama wa AI',
      libraryComms: 'Isomero & Itumanaho',
      financeSecurity: 'Imari & Umutekano',
      reportsAdmin: 'Raporo & Inzego',
      publicPortal: 'Umucyo ku Baturage',
    },
    publicNav: {
      legislation: 'Amategeko',
      voting: 'Amatora',
      members: 'Abagize Inteko',
      petitions: 'Ibitekerezo',
    },
    hero: {
      kicker: 'Inteko Ishinga Amategeko y’u Rwanda n’Amahanga',
      title: 'Imiyoborere Igezweho y’Inteko Ishinga Amategeko',
      description:
        'Ihuriza hamwe gutegura imishinga y’amategeko, amatora y’ikoranabuhanga afite umutekano usesuye, imikorere y’amakomisiyo, ubufasha bwa AI mu ndimi eshatu n’umucyo ku baturage.',
      primaryCta: 'Injira mu Cyumba cy’Inteko',
      secondaryCta: 'Reba Amategeko Yatowe',
    },
    kpis: {
      activeBills: 'Imishinga y’Amategeko Iteganyijwe',
      quorumPresent: 'Umubare w’Abitabiriye Inteko',
      committeesActive: 'Amakomisiyo Ahoraho',
      citizenPetitions: 'Ibitekerezo by’Abaturage',
    },
    aiDisclaimer:
      'Inyandiko yateguwe na AI — Igomba gusuzumwa no kwemezwa n’umukozi w’Inteko ubifitiye ububasha mbere yo kuba inyandiko yemewe.',
  },
};
