import React, { useState } from 'react';
import { CheckCircle2, FileText, Lock, Plus, Search } from 'lucide-react';
import { Bill, WorkspaceState } from '../types/parliament.ts';

interface LegislationViewProps {
  workspace: WorkspaceState;
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  onAskAiAboutBill: (bill: Bill) => void;
}

const STAGES: Bill['stage'][] = ['draft', 'committee_review', 'second_reading', 'voting', 'passed', 'enacted'];

export function LegislationView({
  workspace,
  getIdToken,
  onRefresh,
  onAskAiAboutBill,
}: LegislationViewProps) {
  const [selectedBillId, setSelectedBillId] = useState<number>(workspace.bills[0]?.id ?? 0);
  const [search, setSearch] = useState('');
  const [showDraftForm, setShowDraftForm] = useState(false);

  const [billCode, setBillCode] = useState('LAW-2026-052');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Digital & Constitutional Governance');
  const [summary, setSummary] = useState('');
  const [fullText, setFullText] = useState('');
  const [isConfidential, setIsConfidential] = useState(false);

  const [clauseRef, setClauseRef] = useState('');
  const [proposedText, setProposedText] = useState('');
  const [rationale, setRationale] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const filteredBills = workspace.bills.filter((b) => {
    const hay = `${b.billCode} ${b.title} ${b.category} ${b.sponsorName}`.toLowerCase();
    return !search.trim() || hay.includes(search.toLowerCase());
  });

  const selectedBill = filteredBills.find((b) => b.id === selectedBillId) || filteredBills[0] || null;
  const billAmendments = selectedBill
    ? workspace.amendments.filter((a) => a.billId === selectedBill.id)
    : [];

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/bills', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          parliamentId: workspace.activeParliament?.id,
          billCode,
          title,
          category,
          summary,
          fullText,
          committeeId: workspace.committees[0]?.id,
          isConfidential,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to draft bill');
      setShowDraftForm(false);
      setTitle('');
      setSummary('');
      setFullText('');
      setStatusMsg(`Drafted ${data.bill.billCode} and recorded in legislative registry.`);
      await onRefresh();
      setSelectedBillId(data.bill.id);
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : 'Error creating bill.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceStage = async (bill: Bill) => {
    const idx = STAGES.indexOf(bill.stage);
    if (idx === -1 || idx >= STAGES.length - 1) return;
    const nextStage = STAGES[idx + 1];
    setBusy(true);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/bills/${bill.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ stage: nextStage }),
      });
      if (!res.ok) throw new Error('Failed to advance legislative stage.');
      setStatusMsg(`${bill.billCode} advanced to ${nextStage.replace('_', ' ')}.`);
      await onRefresh();
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : 'Stage update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyHumanReview = async (bill: Bill) => {
    setBusy(true);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/bills/${bill.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ aiReviewedByHuman: true }),
      });
      if (!res.ok) throw new Error('Verification failed.');
      setStatusMsg(`Official human legal sign-off recorded for ${bill.billCode}.`);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleAddAmendment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBill || !clauseRef.trim() || !proposedText.trim()) return;
    setBusy(true);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/bills/${selectedBill.id}/amendments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ clauseRef, proposedText, rationale }),
      });
      if (!res.ok) throw new Error('Failed to submit amendment.');
      setClauseRef('');
      setProposedText('');
      setRationale('');
      setStatusMsg(`Amendment tabled for ${selectedBill.billCode}.`);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3A]">Legislative Management & Bill Workflow</h1>
          <p className="text-sm text-[#5A6A82]">
            Draft legislation, track chamber readings, compare clause amendments, and certify legal reviews.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDraftForm(!showDraftForm)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#C99A3B]" />
          <span>{showDraftForm ? 'Close Draft Form' : 'Draft New Bill'}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="bg-white border border-[#B4832C]/50 rounded-lg px-4 py-3 text-xs font-medium text-[#0B1F3A] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          <span>{statusMsg}</span>
        </div>
      )}

      {showDraftForm && (
        <form onSubmit={handleCreateBill} className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0B1F3A]">Introduce New Draft Bill</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3B4C66] mb-1">Bill Reference Code</label>
              <input
                type="text"
                required
                value={billCode}
                onChange={(e) => setBillCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#3B4C66] mb-1">Bill Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Organic Law on Renewable Energy Grid Modernization"
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3B4C66] mb-1">Policy Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B1F3A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isConfidential}
                  onChange={(e) => setIsConfidential(e.target.checked)}
                />
                <span>Mark as Confidential Committee / Security Instrument</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4C66] mb-1">Executive Summary</label>
            <textarea
              required
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise legislative objective and fiscal scope..."
              className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4C66] mb-1">Draft Statutory Articles</label>
            <textarea
              rows={4}
              value={fullText}
              onChange={(e) => setFullText(e.target.value)}
              placeholder="Article 1: Purpose..."
              className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] cursor-pointer"
            >
              {busy ? 'Recording Draft...' : 'Register Bill Draft'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6E7F99] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter bills by code, title, or sponsor..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
          </div>

          <div className="divide-y divide-[#E2E6EC]">
            {filteredBills.map((bill) => {
              const active = selectedBill?.id === bill.id;
              return (
                <button
                  key={bill.id}
                  type="button"
                  onClick={() => setSelectedBillId(bill.id)}
                  className={`w-full text-left py-3.5 px-3 rounded-lg transition-colors cursor-pointer ${
                    active ? 'bg-[#0B1F3A] text-white' : 'hover:bg-[#F6F7F9] text-[#0B1F3A]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-mono font-semibold ${active ? 'text-[#E9C982]' : 'text-[#8A631E]'}`}>
                      {bill.billCode}
                    </span>
                    <span className={active ? 'text-white/80' : 'text-[#5A6A82]'}>
                      {bill.stage.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm font-semibold mt-1 line-clamp-2">{bill.title}</p>
                  <div className={`text-xs mt-1 flex items-center gap-2 ${active ? 'text-white/75' : 'text-[#6E7F99]'}`}>
                    <span>{bill.sponsorName}</span>
                    {bill.isConfidential && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Restricted
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-6">
          {selectedBill ? (
            <>
              <div className="space-y-2 border-b border-[#E2E6EC] pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6A82]">
                  <span className="font-mono font-semibold text-[#8A631E]">
                    {selectedBill.billCode} · {selectedBill.category}
                  </span>
                  <span>
                    Legal Sign-Off: {selectedBill.aiReviewedByHuman ? 'Verified by Official' : 'Pending Review'}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-[#0B1F3A]">{selectedBill.title}</h2>
                <p className="text-sm text-[#42526B] leading-relaxed">{selectedBill.summary}</p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#3B4C66]">Legislative Progression</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {STAGES.map((st, idx) => {
                    const currentIdx = STAGES.indexOf(selectedBill.stage);
                    const done = idx <= currentIdx;
                    return (
                      <div
                        key={st}
                        className={`px-2 py-2 rounded-md text-center text-[11px] font-semibold border ${
                          done
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                            : 'bg-[#F6F7F9] text-[#6E7F99] border-[#E2E6EC]'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0B1F3A] inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#B4832C]" />
                    Statutory Text Excerpt
                  </span>
                </div>
                <p className="text-xs text-[#3B4C66] whitespace-pre-line leading-relaxed">
                  {selectedBill.fullText}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {selectedBill.stage !== 'enacted' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAdvanceStage(selectedBill)}
                    className="px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] cursor-pointer"
                  >
                    Advance to Next Stage
                  </button>
                )}
                {!selectedBill.aiReviewedByHuman && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleVerifyHumanReview(selectedBill)}
                    className="px-4 py-2 text-xs font-semibold bg-[#C99A3B] text-[#0B1F3A] rounded-md hover:bg-[#D8AD53] cursor-pointer"
                  >
                    Certify Human Legal Review
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onAskAiAboutBill(selectedBill)}
                  className="px-4 py-2 text-xs font-semibold bg-[#F6F7F9] text-[#0B1F3A] border border-[#D4DAE3] rounded-md hover:bg-white cursor-pointer"
                >
                  Analyze Bill with AI Assistant
                </button>
              </div>

              <div className="pt-4 border-t border-[#E2E6EC] space-y-4">
                <h3 className="text-sm font-bold text-[#0B1F3A]">
                  Tabled Amendments ({billAmendments.length})
                </h3>

                {billAmendments.length > 0 ? (
                  <div className="space-y-3">
                    {billAmendments.map((am) => (
                      <div key={am.id} className="p-3.5 bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-[#8A631E]">{am.clauseRef}</span>
                          <span className="font-semibold text-[#0B1F3A] capitalize">{am.status}</span>
                        </div>
                        <p className="text-xs text-[#0B1F3A]">{am.proposedText}</p>
                        <p className="text-[11px] text-[#5A6A82]">
                          Rationale: {am.rationale} · Tabled by {am.authorName}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#6E7F99]">No amendments tabled on this bill yet.</p>
                )}

                <form onSubmit={handleAddAmendment} className="grid grid-cols-1 gap-2.5 pt-2">
                  <input
                    type="text"
                    value={clauseRef}
                    onChange={(e) => setClauseRef(e.target.value)}
                    placeholder="Clause reference (e.g. Article 4, Clause 2)"
                    className="px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
                  />
                  <textarea
                    rows={2}
                    value={proposedText}
                    onChange={(e) => setProposedText(e.target.value)}
                    placeholder="Proposed replacement or addition text..."
                    className="px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={rationale}
                      onChange={(e) => setRationale(e.target.value)}
                      placeholder="Legislative rationale..."
                      className="flex-1 px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] whitespace-nowrap cursor-pointer"
                    >
                      Table Amendment
                    </button>
                  </div>
                </form>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#5A6A82]">Select a legislative bill to inspect its statutory record.</p>
          )}
        </div>
      </div>
    </div>
  );
}
