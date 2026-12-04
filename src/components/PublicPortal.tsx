import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, FileText, Globe, Lock, Search, Users, Vote } from 'lucide-react';
import {
  CHAMBER_HERO_IMAGE,
  PARLIAMENT_EMBLEM_IMAGE,
  PUBLIC_DEFAULT_BILLS,
  PUBLIC_DEFAULT_PETITIONS,
  PUBLIC_DEFAULT_VOTES,
  PUBLIC_MEMBER_PROFILES,
} from '../data/publicPortalDefaults.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { Language, WorkspaceState } from '../types/parliament.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface PublicPortalProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  isAuthenticated: boolean;
  onSignIn: () => void;
  onReturnToWorkspace?: () => void;
  workspace?: WorkspaceState | null;
  onSubmitPetition?: (payload: {
    district: string;
    province: string;
    subject: string;
    details: string;
  }) => Promise<void>;
  authError?: string | null;
  sessionExpiredNotice?: boolean;
}

export function PublicPortal({
  language,
  onLanguageChange,
  isAuthenticated,
  onSignIn,
  onReturnToWorkspace,
  workspace,
  onSubmitPetition,
  authError,
  sessionExpiredNotice,
}: PublicPortalProps) {
  const t = TRANSLATIONS[language];
  const [billSearch, setBillSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [petitionDistrict, setPetitionDistrict] = useState('Gasabo');
  const [petitionProvince, setPetitionProvince] = useState('Kigali City');
  const [petitionSubject, setPetitionSubject] = useState('');
  const [petitionDetails, setPetitionDetails] = useState('');
  const [submittingPetition, setSubmittingPetition] = useState(false);
  const [petitionMessage, setPetitionMessage] = useState<string | null>(null);

  const publicBills = useMemo(() => {
    const source = workspace
      ? workspace.bills.filter((b) => !b.isConfidential)
      : PUBLIC_DEFAULT_BILLS;
    return source.filter((bill) => {
      const matchesStage = stageFilter === 'all' || bill.stage === stageFilter;
      const hay = `${bill.billCode} ${bill.title} ${bill.summary} ${bill.category}`.toLowerCase();
      const matchesSearch = !billSearch.trim() || hay.includes(billSearch.toLowerCase());
      return matchesStage && matchesSearch;
    });
  }, [workspace, billSearch, stageFilter]);

  const publicVotes = useMemo(() => {
    if (!workspace) return PUBLIC_DEFAULT_VOTES;
    return workspace.voteSessions
      .filter((v) => v.isPublic)
      .map((v) => {
        const casts = workspace.voteCasts.filter((c) => c.voteSessionId === v.id);
        return {
          motionTitle: v.motionTitle,
          chamber: workspace.activeParliament?.chamberType || 'Chamber of Deputies',
          date: v.createdAt ? v.createdAt.slice(0, 10) : '2026-11-19',
          yes: casts.filter((c) => c.choice === 'yes').length,
          no: casts.filter((c) => c.choice === 'no').length,
          abstain: casts.filter((c) => c.choice === 'abstain').length,
          outcome: v.status === 'open' ? 'Open Session' : 'Sealed Record',
        };
      });
  }, [workspace]);

  const publicPetitions = useMemo(() => {
    if (!workspace) return PUBLIC_DEFAULT_PETITIONS;
    return workspace.constituencyCases
      .filter((c) => c.isPublicPetition)
      .map((c) => ({
        ticketCode: c.ticketCode,
        district: `${c.district} · ${c.province}`,
        subject: c.subject,
        signatures: c.supportSignatures,
        status: c.responseNotes || c.status.replace('_', ' '),
      }));
  }, [workspace]);

  const handlePetitionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !onSubmitPetition) {
      onSignIn();
      return;
    }
    if (!petitionSubject.trim()) return;
    setSubmittingPetition(true);
    setPetitionMessage(null);
    try {
      await onSubmitPetition({
        district: petitionDistrict,
        province: petitionProvince,
        subject: petitionSubject.trim(),
        details: petitionDetails.trim(),
      });
      setPetitionSubject('');
      setPetitionDetails('');
      setPetitionMessage('Citizen petition registered in the parliamentary constituency ledger.');
    } catch {
      setPetitionMessage('Unable to register petition at this moment.');
    } finally {
      setSubmittingPetition(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0B1F3A]">
      {!onReturnToWorkspace && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E2E6EC]">
          <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <a href="#top" className="text-lg font-extrabold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0">
              {t.brandTitle}
            </a>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#3B4C66]">
              <a href="#legislation" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">
                {t.publicNav.legislation}
              </a>
              <a href="#voting" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">
                {t.publicNav.voting}
              </a>
              <a href="#members" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">
                {t.publicNav.members}
              </a>
              <a href="#petitions" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">
                {t.publicNav.petitions}
              </a>
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={isAuthenticated && onReturnToWorkspace ? onReturnToWorkspace : onSignIn}
                className="px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isAuthenticated ? t.openWorkspace : t.signInCta}
              </button>
            </div>
          </div>
        </header>
      )}

      {(sessionExpiredNotice || authError) && (
        <div className="max-w-[1360px] mx-auto px-6 pt-4">
          <div className="bg-white border border-[#D97706]/40 rounded-lg px-4 py-3 text-sm text-[#0B1F3A] flex items-center justify-between gap-4">
            <span>
              {sessionExpiredNotice
                ? 'Your parliamentary session expired after 30 minutes of inactivity for security compliance. Please sign in again.'
                : authError}
            </span>
            <button
              type="button"
              onClick={onSignIn}
              className="px-3 py-1.5 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md whitespace-nowrap cursor-pointer"
            >
              {t.signInCta}
            </button>
          </div>
        </div>
      )}

      <main id="top" className="max-w-[1360px] mx-auto px-6 py-10 space-y-12">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 bg-white border border-[#E2E6EC] rounded-xl p-8 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <ResilientImage
                    src={PARLIAMENT_EMBLEM_IMAGE}
                    alt="Parliamentary Crest"
                    className="w-10 h-10 rounded-md object-cover border border-[#E2E6EC]"
                  />
                  <span className="text-xs font-semibold tracking-wide text-[#8A631E]">
                    {t.hero.kicker}
                  </span>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg">
                  {(['en', 'fr', 'rw'] as Language[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => onLanguageChange(lang)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        language === lang
                          ? 'bg-[#0B1F3A] text-white'
                          : 'text-[#4B5B75] hover:text-[#0B1F3A]'
                      }`}
                    >
                      {lang.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0B1F3A] leading-tight text-balance">
                {t.hero.title}
              </h1>

              <p className="text-[15px] leading-relaxed text-[#42526B] max-w-xl">
                {t.hero.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onReturnToWorkspace || onSignIn}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{isAuthenticated && onReturnToWorkspace ? t.openWorkspace : t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4 text-[#C99A3B]" />
              </button>

              <a
                href="#legislation"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] bg-[#F6F7F9] border border-[#D4DAE3] rounded-md hover:bg-white transition-colors whitespace-nowrap"
              >
                {t.hero.secondaryCta}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#E2E6EC] bg-[#0B1F3A] relative min-h-[320px]">
            <ResilientImage
              src={CHAMBER_HERO_IMAGE}
              alt="Modern Parliamentary Chamber Plenary Hall"
              className="w-full h-full object-cover lg:h-full"
              fallbackLabel="Parliament of the Republic of Rwanda · Plenary Chamber"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1F3A]/90 via-[#0B1F3A]/45 to-transparent p-6">
              <p className="text-xs font-medium text-[#E9C982]">
                Public Transparency Portal · Kigali & Partner Assemblies
              </p>
              <p className="text-sm font-semibold text-white mt-1">
                Plenary Sitting No. 14 · Live Legislative & Electronic Voting Oversight
              </p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: t.kpis.activeBills, value: String(publicBills.length), meta: '2026 Legislative Term' },
            { label: t.kpis.quorumPresent, value: '68 / 80', meta: '85.0% Chamber Quorum' },
            { label: t.kpis.committeesActive, value: '5', meta: 'Standing Oversight Bodies' },
            { label: t.kpis.citizenPetitions, value: String(publicPetitions.length), meta: 'Verified Submissions' },
          ].map((item) => (
            <div key={item.label} className="bg-white border border-[#E2E6EC] rounded-xl p-5">
              <p className="text-xs font-medium text-[#5A6A82]">{item.label}</p>
              <p className="text-2xl font-bold text-[#0B1F3A] font-mono tabular-nums mt-2">{item.value}</p>
              <p className="text-xs text-[#6E7F99] mt-1">{item.meta}</p>
            </div>
          ))}
        </section>

        <section id="legislation" className="bg-white border border-[#E2E6EC] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E6EC] pb-5">
            <div>
              <h2 className="text-xl font-bold text-[#0B1F3A]">Published Legislation & Bill Tracker</h2>
              <p className="text-sm text-[#5A6A82] mt-1">
                Public legislative pipeline from committee scrutiny to final enactment. Confidential national security instruments are excluded.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#6E7F99] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={billSearch}
                  onChange={(e) => setBillSearch(e.target.value)}
                  placeholder="Search bill code or title..."
                  className="pl-9 pr-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md text-[#0B1F3A] focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'voting', label: 'Voting' },
                  { id: 'second_reading', label: '2nd Reading' },
                  { id: 'enacted', label: 'Enacted' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStageFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      stageFilter === tab.id ? 'bg-white text-[#0B1F3A] shadow-sm' : 'text-[#5A6A82] hover:text-[#0B1F3A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="divide-y divide-[#E2E6EC]">
            {publicBills.map((bill) => (
              <div key={bill.billCode} className="py-5 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6A82]">
                    <span className="font-mono font-semibold text-[#8A631E]">{bill.billCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{bill.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Sponsor: {bill.sponsorName}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#0B1F3A]">{bill.title}</h3>
                  <p className="text-sm text-[#4B5B75] leading-relaxed">{bill.summary}</p>
                </div>

                <div className="shrink-0 flex items-center gap-4 text-xs font-semibold">
                  <span className="text-[#0B1F3A] capitalize">
                    Stage: {bill.stage.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="voting" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E6EC] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A]">Disclosed Parliamentary Voting Records</h2>
                <p className="text-xs text-[#5A6A82] mt-1">
                  Authorized public division tallies certified by the Office of the Clerk.
                </p>
              </div>
              <Vote className="w-5 h-5 text-[#B4832C]" />
            </div>

            <div className="space-y-4">
              {publicVotes.map((vote) => {
                const total = Math.max(vote.yes + vote.no + vote.abstain, 1);
                const yesPct = Math.round((vote.yes / total) * 100);
                return (
                  <div key={vote.motionTitle} className="p-4 bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6A82]">
                      <span>{vote.chamber} · {vote.date}</span>
                      <span className="font-semibold text-[#0B1F3A]">{vote.outcome}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#0B1F3A]">{vote.motionTitle}</h3>
                    <div className="h-2 bg-[#E2E6EC] rounded-full overflow-hidden">
                      <div className="h-full bg-[#0B1F3A]" style={{ width: `${yesPct}%` }} />
                    </div>
                    <div className="flex items-center gap-6 text-xs font-mono tabular-nums text-[#3B4C66]">
                      <span>YES: {vote.yes}</span>
                      <span>NO: {vote.no}</span>
                      <span>ABSTAIN: {vote.abstain}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div id="petitions" className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E6EC] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A]">Citizen Petitions & Consultations</h2>
                <p className="text-xs text-[#5A6A82] mt-1">
                  Submit community concerns or development proposals directly to parliamentary committees.
                </p>
              </div>
              <FileText className="w-5 h-5 text-[#B4832C]" />
            </div>

            <div className="space-y-3">
              {publicPetitions.map((pet) => (
                <div key={pet.ticketCode} className="pb-3 border-b border-[#E2E6EC] last:border-b-0 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#5A6A82]">
                    <span className="font-mono font-semibold text-[#8A631E]">{pet.ticketCode}</span>
                    <span className="font-mono tabular-nums">{pet.signatures} signatures</span>
                  </div>
                  <p className="text-sm font-semibold text-[#0B1F3A]">{pet.subject}</p>
                  <p className="text-xs text-[#5A6A82]">{pet.district} · {pet.status}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handlePetitionSubmit} className="pt-2 space-y-3 border-t border-[#E2E6EC]">
              <p className="text-xs font-semibold text-[#0B1F3A]">Submit a Public Petition</p>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={petitionDistrict}
                  onChange={(e) => setPetitionDistrict(e.target.value)}
                  placeholder="District (e.g. Gasabo)"
                  className="px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
                />
                <input
                  type="text"
                  value={petitionProvince}
                  onChange={(e) => setPetitionProvince(e.target.value)}
                  placeholder="Province"
                  className="px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
                />
              </div>
              <input
                type="text"
                value={petitionSubject}
                onChange={(e) => setPetitionSubject(e.target.value)}
                placeholder="Petition subject..."
                className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
              <textarea
                rows={2}
                value={petitionDetails}
                onChange={(e) => setPetitionDetails(e.target.value)}
                placeholder="Describe community concern or legislative request..."
                className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
              {petitionMessage && (
                <p className="text-xs text-[#16A34A] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{petitionMessage}</span>
                </p>
              )}
              <button
                type="submit"
                disabled={submittingPetition}
                className="w-full py-2.5 px-4 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] transition-colors cursor-pointer disabled:opacity-60"
              >
                {isAuthenticated
                  ? submittingPetition
                    ? 'Submitting Petition...'
                    : 'Submit Verified Petition'
                  : 'Sign In with Google to Submit Petition'}
              </button>
            </form>
          </div>
        </section>

        <section id="members" className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#0B1F3A]">Official Parliament Member Profiles</h2>
              <p className="text-sm text-[#5A6A82] mt-1">
                Verified leadership and constituency representatives across the Chamber of Deputies and Senate.
              </p>
            </div>
            <Users className="w-5 h-5 text-[#B4832C]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PUBLIC_MEMBER_PROFILES.map((member) => (
              <div key={member.name} className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-square w-full overflow-hidden bg-[#ECEFF4]">
                  <ResilientImage
                    src={member.image}
                    alt={member.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <p className="text-xs font-medium text-[#8A631E]">{member.chamber}</p>
                  <h3 className="text-base font-bold text-[#0B1F3A]">{member.name}</h3>
                  <p className="text-xs text-[#42526B]">{member.roleTitle}</p>
                  <div className="pt-3 mt-3 border-t border-[#E2E6EC] flex items-center justify-between text-xs text-[#5A6A82]">
                    <span>{member.constituency}</span>
                    <span className="font-mono tabular-nums font-semibold text-[#0B1F3A]">
                      {member.attendanceRate} attendance
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#0B1F3A] text-white rounded-xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E9C982]">
              <Lock className="w-3.5 h-3.5" />
              <span>Enterprise Security & Confidential Record Isolation</span>
            </div>
            <h2 className="text-xl font-bold">Authorized Parliamentary Chamber Workspace</h2>
            <p className="text-sm text-white/80 leading-relaxed">
              Speakers, Senators, MPs, Committee Chairs, Clerks, Legal Advisors, and Administrators sign in via multi-factor authenticated Google SSO to access legislative drafting, electronic floor voting, AI legal analysis, and audit trails.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onReturnToWorkspace || onSignIn}
              className="px-5 py-2.5 text-sm font-semibold bg-[#C99A3B] text-[#0B1F3A] rounded-md hover:bg-[#D8AD53] transition-colors whitespace-nowrap cursor-pointer"
            >
              {isAuthenticated && onReturnToWorkspace ? t.openWorkspace : t.signInCta}
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E6EC] bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5A6A82]">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#B4832C]" />
            <span>PARLIAMENTARIAN PRO · Sovereign Digital Legislative Governance</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#legislation" className="hover:text-[#0B1F3A]">Published Bills</a>
            <a href="#voting" className="hover:text-[#0B1F3A]">Public Votes</a>
            <a href="#petitions" className="hover:text-[#0B1F3A]">Citizen Petitions</a>
            <span className="flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" />
              <span>EN / FR / RW</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
