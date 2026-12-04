import React from 'react';
import { ArrowUpRight, Calendar, FileText, ShieldCheck, Users, Vote } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { Language, ROLE_LABELS, WorkspaceSection, WorkspaceState } from '../types/parliament.ts';

interface DashboardViewProps {
  workspace: WorkspaceState;
  language: Language;
  onNavigate: (section: WorkspaceSection) => void;
}

export function DashboardView({ workspace, language, onNavigate }: DashboardViewProps) {
  const t = TRANSLATIONS[language];
  const { user, bills, sessions, voteSessions, committees, constituencyCases, messages } = workspace;

  const stageCounts = [
    { key: 'draft', label: 'Draft', count: bills.filter((b) => b.stage === 'draft').length },
    { key: 'committee_review', label: 'Committee', count: bills.filter((b) => b.stage === 'committee_review').length },
    { key: 'second_reading', label: '2nd Reading', count: bills.filter((b) => b.stage === 'second_reading').length },
    { key: 'voting', label: 'Voting', count: bills.filter((b) => b.stage === 'voting').length },
    { key: 'enacted', label: 'Enacted', count: bills.filter((b) => b.stage === 'passed' || b.stage === 'enacted').length },
  ];
  const maxStage = Math.max(...stageCounts.map((s) => s.count), 1);

  const liveSession = sessions.find((s) => s.status === 'live') || sessions[0];
  const openVotes = voteSessions.filter((v) => v.status === 'open');

  const rolePriorities: Record<string, { title: string; actionLabel: string; target: WorkspaceSection }[]> = {
    speaker: [
      { title: 'Preside over Plenary Sitting No. 14 and certify chamber quorum', actionLabel: 'Open Plenary Floor', target: 'sessions_voting' },
      { title: 'Review LAW-2026-041 awaiting final electronic floor vote', actionLabel: 'Inspect Bill', target: 'legislation' },
      { title: 'Verify quarterly audit integrity & human-official AI reviews', actionLabel: 'Audit Ledger', target: 'finance_security' },
    ],
    mp: [
      { title: 'Cast verified electronic ballot on open floor motions', actionLabel: 'Electronic Voting', target: 'sessions_voting' },
      { title: 'Prepare speech & Kinyarwanda brief with AI Legal Assistant', actionLabel: 'Launch AI Assistant', target: 'ai_assistant' },
      { title: 'Follow up on assigned constituency development requests', actionLabel: 'Constituency Desk', target: 'committees_constituency' },
    ],
    senator: [
      { title: 'Review constitutional compatibility of passed Chamber bills', actionLabel: 'Review Legislation', target: 'legislation' },
      { title: 'Inspect Senate Standing Committee security & treaty inquiries', actionLabel: 'Committee Oversight', target: 'committees_constituency' },
      { title: 'Access restricted legal counsel opinions in Digital Library', actionLabel: 'Parliamentary Library', target: 'library_comms' },
    ],
  };

  const priorities = rolePriorities[user.role] || [
    { title: 'Review active legislative pipeline and pending committee amendments', actionLabel: 'Legislation', target: 'legislation' as WorkspaceSection },
    { title: 'Monitor live plenary sittings, attendance, and electronic voting', actionLabel: 'Sessions & Voting', target: 'sessions_voting' as WorkspaceSection },
    { title: 'Draft trilingual briefs and legal analyses with AI Assistant', actionLabel: 'AI Assistant', target: 'ai_assistant' as WorkspaceSection },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6A82]">
            <span className="font-semibold text-[#8A631E]">{workspace.activeParliament?.name || 'Parliament of Rwanda'}</span>
            <span aria-hidden="true">·</span>
            <span>{user.chamber}</span>
            <span aria-hidden="true">·</span>
            <span>{user.constituency}</span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">
            {user.fullName} — {ROLE_LABELS[user.role][language]}
          </h1>
          <p className="text-sm text-[#4B5B75]">
            {user.mfaVerified
              ? 'Multi-factor session verified. Authorized for legislative operations and real-time chamber participation.'
              : 'Standard SSO active. Complete 6-digit MFA verification in Security to unlock cryptographic vote signing.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('sessions_voting')}
            className="px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] transition-colors whitespace-nowrap cursor-pointer"
          >
            {openVotes.length > 0 ? `Open Voting (${openVotes.length})` : 'View Sessions'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ai_assistant')}
            className="px-4 py-2 text-xs font-semibold bg-[#F6F7F9] text-[#0B1F3A] border border-[#D4DAE3] rounded-md hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
          >
            AI Legal Brief
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#5A6A82]">
            <span>{t.kpis.activeBills}</span>
            <FileText className="w-4 h-4 text-[#B4832C]" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] mt-2">{bills.length}</p>
          <p className="text-xs text-[#6E7F99] mt-1">
            {bills.filter((b) => b.aiReviewedByHuman).length} human-verified briefs
          </p>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#5A6A82]">
            <span>{t.kpis.quorumPresent}</span>
            <Calendar className="w-4 h-4 text-[#B4832C]" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] mt-2">
            {liveSession ? `${liveSession.attendeesPresent} / ${liveSession.quorumRequired}` : '0 / 54'}
          </p>
          <p className="text-xs text-[#16A34A] font-medium mt-1">
            {liveSession && liveSession.attendeesPresent >= liveSession.quorumRequired ? 'Quorum Certified' : 'Pending Roll Call'}
          </p>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#5A6A82]">
            <span>{t.kpis.committeesActive}</span>
            <Users className="w-4 h-4 text-[#B4832C]" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] mt-2">{committees.length}</p>
          <p className="text-xs text-[#6E7F99] mt-1">
            {committees.reduce((acc, c) => acc + c.activeInvestigations, 0)} active inquiries
          </p>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#5A6A82]">
            <span>{t.kpis.citizenPetitions}</span>
            <Vote className="w-4 h-4 text-[#B4832C]" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] mt-2">{constituencyCases.length}</p>
          <p className="text-xs text-[#6E7F99] mt-1">
            {constituencyCases.filter((c) => c.status === 'resolved').length} resolved cases
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A]">Legislative Pipeline & Committee Execution</h2>
              <p className="text-xs text-[#5A6A82] mt-0.5">Distribution of active bills across constitutional stages</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('legislation')}
              className="text-xs font-semibold text-[#8A631E] hover:text-[#0B1F3A] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Manage Bills</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 pt-2">
            {stageCounts.map((stage) => {
              const pct = Math.round((stage.count / maxStage) * 100);
              return (
                <div key={stage.key} className="grid grid-cols-12 items-center gap-3">
                  <span className="col-span-3 text-xs font-medium text-[#3B4C66]">{stage.label}</span>
                  <div className="col-span-7 h-3 bg-[#F6F7F9] border border-[#E2E6EC] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#0B1F3A] transition-all duration-300"
                      style={{ width: `${Math.max(pct, stage.count > 0 ? 12 : 0)}%` }}
                    />
                  </div>
                  <span className="col-span-2 text-right text-xs font-mono tabular-nums font-semibold text-[#0B1F3A]">
                    {stage.count}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#E2E6EC] grid grid-cols-1 sm:grid-cols-3 gap-4">
            {committees.slice(0, 3).map((comm) => (
              <div key={comm.id} className="space-y-1">
                <p className="text-xs font-semibold text-[#0B1F3A] truncate">{comm.name}</p>
                <div className="flex items-center justify-between text-xs text-[#5A6A82]">
                  <span>Implementation</span>
                  <span className="font-mono tabular-nums font-semibold text-[#0B1F3A]">
                    {comm.implementationRate}%
                  </span>
                </div>
                <div className="h-1.5 bg-[#ECEFF4] rounded-full overflow-hidden">
                  <div className="h-full bg-[#B4832C]" style={{ width: `${comm.implementationRate}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A]">Official Responsibilities & Priorities</h2>
            <p className="text-xs text-[#5A6A82] mt-0.5">Role-calibrated action queue for current parliamentary sitting</p>
          </div>

          <div className="divide-y divide-[#E2E6EC]">
            {priorities.map((item) => (
              <div key={item.title} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                <p className="text-sm text-[#0B1F3A] leading-snug">{item.title}</p>
                <button
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-[#F6F7F9] border border-[#D4DAE3] rounded-md hover:bg-[#0B1F3A] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {item.actionLabel}
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E2E6EC] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0B1F3A]">Official Announcements</span>
              <ShieldCheck className="w-4 h-4 text-[#B4832C]" />
            </div>
            {messages.slice(0, 2).map((msg) => (
              <div key={msg.id} className="text-xs space-y-0.5">
                <p className="font-semibold text-[#0B1F3A]">{msg.subject}</p>
                <p className="text-[#5A6A82]">
                  {msg.senderName} · {msg.priority.replace('_', ' ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
