import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AiAssistantView } from './components/AiAssistantView.tsx';
import { CommitteesConstituencyView } from './components/CommitteesConstituencyView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { FinanceSecurityAdminView } from './components/FinanceSecurityAdminView.tsx';
import { LegislationView } from './components/LegislationView.tsx';
import { LibraryCommsView } from './components/LibraryCommsView.tsx';
import { PublicPortal } from './components/PublicPortal.tsx';
import { ResilientImage } from './components/ResilientImage.tsx';
import { SessionsVotingView } from './components/SessionsVotingView.tsx';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { PARLIAMENT_EMBLEM_IMAGE } from './data/publicPortalDefaults.ts';
import { TRANSLATIONS } from './i18n/translations.ts';
import {
  Bill,
  Language,
  ParliamentaryRole,
  ROLE_LABELS,
  WorkspaceSection,
  WorkspaceState,
} from './types/parliament.ts';

function ParliamentarianShell() {
  const { firebaseUser, loading, authError, sessionExpiredNotice, signInWithGoogle, logout, getIdToken } =
    useAuth();
  const [language, setLanguage] = useState<Language>('en');
  const [section, setSection] = useState<WorkspaceSection>('dashboard');
  const [showPublicMode, setShowPublicMode] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [preselectedBill, setPreselectedBill] = useState<Bill | null>(null);

  const t = TRANSLATIONS[language];

  const loadWorkspace = useCallback(
    async (parliamentIdOverride?: number) => {
      if (!firebaseUser) {
        setWorkspace(null);
        return;
      }
      setLoadingWorkspace(true);
      setWorkspaceError(null);
      try {
        const token = await getIdToken();
        await fetch('/api/auth/sync', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const url = parliamentIdOverride
          ? `/api/workspace/bootstrap?parliamentId=${parliamentIdOverride}`
          : '/api/workspace/bootstrap';
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load workspace');
        setWorkspace(data);
      } catch (err: unknown) {
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to load chamber workspace.');
      } finally {
        setLoadingWorkspace(false);
      }
    },
    [firebaseUser, getIdToken]
  );

  useEffect(() => {
    if (firebaseUser) {
      void loadWorkspace();
    } else {
      setWorkspace(null);
    }
  }, [firebaseUser, loadWorkspace]);

  const handleRoleChange = async (newRole: ParliamentaryRole) => {
    if (!firebaseUser) return;
    const token = await getIdToken();
    await fetch('/api/auth/role', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ role: newRole }),
    });
    await loadWorkspace(workspace?.activeParliament?.id);
  };

  const handleParliamentSwitch = async (parliamentId: number) => {
    if (!firebaseUser) return;
    const token = await getIdToken();
    await fetch('/api/auth/role', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ parliamentId }),
    });
    await loadWorkspace(parliamentId);
  };

  const handlePublicPetitionSubmit = async (payload: {
    district: string;
    province: string;
    subject: string;
    details: string;
  }) => {
    const token = await getIdToken();
    const res = await fetch('/api/constituency', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        parliamentId: workspace?.activeParliament?.id,
        district: payload.district,
        province: payload.province,
        category: 'petition',
        subject: payload.subject,
        details: payload.details,
        isPublicPetition: true,
      }),
    });
    if (!res.ok) throw new Error('Failed to submit petition');
    await loadWorkspace(workspace?.activeParliament?.id);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-sm font-bold text-[#0B1F3A]">PARLIAMENTARIAN PRO</p>
          <p className="text-xs text-[#5A6A82]">Initializing secure institutional session...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || showPublicMode || section === 'public_portal') {
    return (
      <PublicPortal
        language={language}
        onLanguageChange={setLanguage}
        isAuthenticated={Boolean(firebaseUser)}
        onSignIn={() => void signInWithGoogle()}
        onReturnToWorkspace={
          firebaseUser
            ? () => {
                setShowPublicMode(false);
                setSection('dashboard');
              }
            : undefined
        }
        workspace={workspace}
        onSubmitPetition={firebaseUser ? handlePublicPetitionSubmit : undefined}
        authError={authError}
        sessionExpiredNotice={sessionExpiredNotice}
      />
    );
  }

  const navItems: { id: WorkspaceSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'legislation', label: t.nav.legislation, icon: FileText },
    { id: 'sessions_voting', label: t.nav.sessionsVoting, icon: Calendar },
    { id: 'committees_constituency', label: t.nav.committeesConstituency, icon: Users },
    { id: 'ai_assistant', label: t.nav.aiAssistant, icon: Sparkles },
    { id: 'library_comms', label: t.nav.libraryComms, icon: BookOpen },
    { id: 'finance_security', label: t.nav.financeSecurity, icon: Shield },
    { id: 'reports_admin', label: t.nav.reportsAdmin, icon: BarChart3 },
    { id: 'public_portal', label: t.nav.publicPortal, icon: Globe },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0B1F3A] flex">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] bg-[#0B1F3A] text-white flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ResilientImage
                src={PARLIAMENT_EMBLEM_IMAGE}
                alt="Parliament Emblem"
                className="w-9 h-9 rounded-md object-cover border border-[#C99A3B]/50"
              />
              <div>
                <p className="text-sm font-extrabold tracking-tight text-white">PARLIAMENTARIAN PRO</p>
                <p className="text-[11px] text-[#E9C982]">Digital Governance</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-white/80 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {workspace && (
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div>
                <label className="block text-[11px] text-white/60 mb-1">Active Legislature</label>
                <div className="relative">
                  <Building2 className="w-3.5 h-3.5 text-[#E9C982] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={workspace.activeParliament?.id || ''}
                    onChange={(e) => void handleParliamentSwitch(Number(e.target.value))}
                    className="w-full pl-8 pr-2 py-1.5 text-xs bg-[#132C4E] border border-white/15 rounded-md text-white"
                  >
                    {workspace.parliaments.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.country}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-white/60 mb-1">Official Role Context</label>
                <select
                  value={workspace.user.role}
                  onChange={(e) => void handleRoleChange(e.target.value as ParliamentaryRole)}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#132C4E] border border-white/15 rounded-md text-white"
                >
                  {(Object.keys(ROLE_LABELS) as ParliamentaryRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r][language]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'public_portal') {
                      setShowPublicMode(true);
                    } else {
                      setShowPublicMode(false);
                      setSection(item.id);
                    }
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C99A3B] text-[#0B1F3A]'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-1 bg-[#132C4E] p-1 rounded-md">
            {(['en', 'fr', 'rw'] as Language[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`flex-1 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                  language === lang ? 'bg-[#C99A3B] text-[#0B1F3A]' : 'text-white/75 hover:text-white'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-white/85 hover:text-white bg-white/5 hover:bg-white/10 rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#E2E6EC] px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-[#0B1F3A] border border-[#E2E6EC] rounded-md"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-[#5A6A82] truncate">
              <span className="font-semibold text-[#0B1F3A]">
                {workspace?.activeParliament?.name || 'Parliament of Rwanda'}
              </span>
              <span className="mx-2">/</span>
              <span>{navItems.find((n) => n.id === section)?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-[#5A6A82]">
              {workspace?.user.email || firebaseUser.email}
            </span>
            <button
              type="button"
              onClick={() => setShowPublicMode(true)}
              className="px-3.5 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-[#F6F7F9] border border-[#D4DAE3] rounded-md hover:bg-white whitespace-nowrap cursor-pointer"
            >
              {t.publicPortal}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1280px] w-full mx-auto">
          {workspaceError ? (
            <div className="bg-white border border-[#DC2626]/40 rounded-xl p-6 space-y-3">
              <p className="text-sm font-bold text-[#DC2626]">Workspace Connection Error</p>
              <p className="text-xs text-[#42526B]">{workspaceError}</p>
              <button
                type="button"
                onClick={() => void loadWorkspace()}
                className="px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : loadingWorkspace && !workspace ? (
            <div className="space-y-4">
              <div className="h-28 bg-white border border-[#E2E6EC] rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-white border border-[#E2E6EC] rounded-xl animate-pulse" />
                ))}
              </div>
            </div>
          ) : workspace ? (
            <>
              {section === 'dashboard' && (
                <DashboardView workspace={workspace} language={language} onNavigate={setSection} />
              )}
              {section === 'legislation' && (
                <LegislationView
                  workspace={workspace}
                  getIdToken={getIdToken}
                  onRefresh={() => loadWorkspace(workspace.activeParliament?.id)}
                  onAskAiAboutBill={(bill) => {
                    setPreselectedBill(bill);
                    setSection('ai_assistant');
                  }}
                />
              )}
              {section === 'sessions_voting' && (
                <SessionsVotingView
                  workspace={workspace}
                  getIdToken={getIdToken}
                  onRefresh={() => loadWorkspace(workspace.activeParliament?.id)}
                />
              )}
              {section === 'committees_constituency' && (
                <CommitteesConstituencyView
                  workspace={workspace}
                  getIdToken={getIdToken}
                  onRefresh={() => loadWorkspace(workspace.activeParliament?.id)}
                />
              )}
              {section === 'ai_assistant' && (
                <AiAssistantView
                  workspace={workspace}
                  language={language}
                  getIdToken={getIdToken}
                  onRefresh={() => loadWorkspace(workspace.activeParliament?.id)}
                  preselectedBill={preselectedBill}
                />
              )}
              {section === 'library_comms' && (
                <LibraryCommsView
                  workspace={workspace}
                  getIdToken={getIdToken}
                  onRefresh={() => loadWorkspace(workspace.activeParliament?.id)}
                />
              )}
              {(section === 'finance_security' || section === 'reports_admin') && (
                <FinanceSecurityAdminView
                  mode={section}
                  workspace={workspace}
                  getIdToken={getIdToken}
                  onRefresh={() => loadWorkspace(workspace.activeParliament?.id)}
                />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ParliamentarianShell />
    </AuthProvider>
  );
}
