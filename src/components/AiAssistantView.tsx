import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, FileText, Languages, ShieldAlert } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { Bill, Language, WorkspaceState } from '../types/parliament.ts';

interface AiAssistantViewProps {
  workspace: WorkspaceState;
  language: Language;
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  preselectedBill: Bill | null;
}

const TASK_MODES = [
  { id: 'summarize', label: 'Summarize Legislation' },
  { id: 'explain', label: 'Explain Legal Terms' },
  { id: 'compare', label: 'Compare Bill & Amendments' },
  { id: 'brief', label: 'Meeting Brief & Questions' },
  { id: 'speech', label: 'Draft Parliamentary Speech' },
  { id: 'translate', label: 'Translate (EN / FR / RW)' },
  { id: 'research', label: 'Cited Research Report' },
];

export function AiAssistantView({
  workspace,
  language,
  getIdToken,
  onRefresh,
  preselectedBill,
}: AiAssistantViewProps) {
  const t = TRANSLATIONS[language];
  const [taskType, setTaskType] = useState('summarize');
  const [targetLanguage, setTargetLanguage] = useState('English');
  const [selectedBillId, setSelectedBillId] = useState<string>(preselectedBill ? String(preselectedBill.id) : '');
  const [promptText, setPromptText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [responseText, setResponseText] = useState('');
  const [sources, setSources] = useState<{ docCode: string; title: string; year: number }[]>([]);
  const [verifiedNotice, setVerifiedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedBill) {
      setSelectedBillId(String(preselectedBill.id));
      setPromptText(
        `Analyze ${preselectedBill.billCode} (${preselectedBill.title}), highlight key constitutional obligations, and summarize implementation risks.`
      );
    }
  }, [preselectedBill]);

  const handleRunAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) return;
    setLoading(true);
    setError(null);
    setVerifiedNotice(null);

    try {
      const selectedBill = workspace.bills.find((b) => String(b.id) === selectedBillId);
      const billAmendments = selectedBill
        ? workspace.amendments.filter((a) => a.billId === selectedBill.id)
        : [];
      const billContext = selectedBill
        ? `${selectedBill.billCode}: ${selectedBill.title}\nSummary: ${selectedBill.summary}\nText:\n${selectedBill.fullText}\nAmendments:\n${billAmendments
            .map((a) => `- ${a.clauseRef}: ${a.proposedText} (Status: ${a.status})`)
            .join('\n')}`
        : undefined;

      const token = await getIdToken();
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          taskType,
          targetLanguage,
          promptText,
          parliamentId: workspace.activeParliament?.id,
          billContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI Parliamentary Assistant request failed.');
      }
      setResponseText(data.text || '');
      setSources(data.sources || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to complete AI analysis.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndArchive = async () => {
    if (!responseText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/ai/approve-draft', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          parliamentId: workspace.activeParliament?.id,
          title: `Parliamentary Brief (${taskType})`,
          content: responseText,
          docType: 'research_brief',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');
      setVerifiedNotice(
        `Human-official sign-off recorded. Archived in Parliamentary Library as ${data.document.docCode}.`
      );
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to archive verified brief.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#0B1F3A]">AI Parliamentary Legal & Research Assistant</h1>
        <p className="text-sm text-[#5A6A82]">
          Grounded in the Parliamentary Library and active bills, with mandatory human-official verification before institutional entry.
        </p>
      </div>

      <div className="bg-white border border-[#B4832C]/50 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-[#0B1F3A]">
        <ShieldAlert className="w-4 h-4 text-[#B4832C] shrink-0 mt-0.5" />
        <span>{t.aiDisclaimer}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleRunAssistant} className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#3B4C66]">Task Mode</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {TASK_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setTaskType(mode.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-md text-left border transition-colors cursor-pointer ${
                    taskType === mode.id
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : 'bg-[#F6F7F9] text-[#3B4C66] border-[#E2E6EC] hover:text-[#0B1F3A]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3B4C66] mb-1">Attach Bill Context</label>
              <select
                value={selectedBillId}
                onChange={(e) => setSelectedBillId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              >
                <option value="">General Library Search</option>
                {workspace.bills.map((b) => (
                  <option key={b.id} value={String(b.id)}>
                    {b.billCode} — {b.title.slice(0, 32)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B4C66] mb-1 flex items-center gap-1">
                <Languages className="w-3.5 h-3.5 text-[#B4832C]" />
                <span>Output Language</span>
              </label>
              <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              >
                <option value="English">English</option>
                <option value="French">Français (French)</option>
                <option value="Kinyarwanda">Ikinyarwanda (Kinyarwanda)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4C66] mb-1">
              Parliamentary Query or Text for Analysis / Translation
            </label>
            <textarea
              rows={6}
              required
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="e.g., Summarize the human oversight clauses of LAW-2026-041 and prepare 3 committee scrutiny questions in Kinyarwanda..."
              className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Generating Cited Analysis...' : 'Generate Advisory Brief'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#B4832C]" />
                <h2 className="text-sm font-bold text-[#0B1F3A]">Advisory Draft & Cited Sources</h2>
              </div>
              <span className="text-xs font-mono text-[#5A6A82]">Draft Status: Unverified AI Output</span>
            </div>

            {error && (
              <div className="p-3 bg-[#DC2626]/10 border border-[#DC2626]/30 rounded-lg text-xs text-[#DC2626]">
                {error}
              </div>
            )}

            {verifiedNotice && (
              <div className="p-3 bg-[#16A34A]/10 border border-[#16A34A]/30 rounded-lg text-xs text-[#16A34A] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{verifiedNotice}</span>
              </div>
            )}

            {responseText ? (
              <div className="text-sm text-[#0B1F3A] whitespace-pre-wrap leading-relaxed max-h-[460px] overflow-y-auto pr-2">
                {responseText}
              </div>
            ) : (
              <div className="py-16 text-center space-y-2">
                <BookOpen className="w-7 h-7 text-[#B4832C] mx-auto" />
                <p className="text-sm font-semibold text-[#0B1F3A]">Ready for Legislative Analysis</p>
                <p className="text-xs text-[#5A6A82] max-w-md mx-auto">
                  Select a task mode, attach a bill or enter legal text, and choose English, French, or Kinyarwanda output. All responses retrieve matching Parliamentary Library sources.
                </p>
              </div>
            )}
          </div>

          {sources.length > 0 && (
            <div className="pt-4 border-t border-[#E2E6EC] space-y-3">
              <p className="text-xs font-semibold text-[#3B4C66]">Retrieved Parliamentary Library References</p>
              <div className="space-y-1">
                {sources.map((s) => (
                  <p key={s.docCode} className="text-xs text-[#4B5B75]">
                    <span className="font-mono font-semibold text-[#8A631E]">{s.docCode}</span> · {s.title} ({s.year})
                  </p>
                ))}
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={loading || !responseText}
                  onClick={handleVerifyAndArchive}
                  className="px-4 py-2 text-xs font-semibold bg-[#C99A3B] text-[#0B1F3A] rounded-md hover:bg-[#D8AD53] cursor-pointer"
                >
                  Approve Human Review & Archive to Library
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
