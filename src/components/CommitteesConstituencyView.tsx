import React, { useState } from 'react';
import { CheckCircle2, MessageSquare, Plus, Users } from 'lucide-react';
import { WorkspaceState } from '../types/parliament.ts';

interface CommitteesConstituencyViewProps {
  workspace: WorkspaceState;
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
}

export function CommitteesConstituencyView({
  workspace,
  getIdToken,
  onRefresh,
}: CommitteesConstituencyViewProps) {
  const [tab, setTab] = useState<'committees' | 'constituency'>('committees');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [commName, setCommName] = useState('');
  const [commMandate, setCommMandate] = useState('');
  const [commHearing, setCommHearing] = useState('2026-12-10');

  const [district, setDistrict] = useState('Gasabo');
  const [province, setProvince] = useState('Kigali City');
  const [citizenName, setCitizenName] = useState('');
  const [category, setCategory] = useState('concern');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [isPublicPetition, setIsPublicPetition] = useState(false);

  const handleCreateCommittee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commName.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/committees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          parliamentId: workspace.activeParliament?.id,
          name: commName,
          mandate: commMandate,
          nextHearingDate: commHearing,
        }),
      });
      if (!res.ok) throw new Error('Failed to establish committee.');
      setCommName('');
      setCommMandate('');
      setFeedback('Standing parliamentary committee established.');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/constituency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          parliamentId: workspace.activeParliament?.id,
          district,
          province,
          citizenName,
          category,
          subject,
          details,
          isPublicPetition,
        }),
      });
      if (!res.ok) throw new Error('Failed to log constituency concern.');
      setSubject('');
      setDetails('');
      setCitizenName('');
      setFeedback('Constituency case logged and assigned.');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleResolveCase = async (id: number) => {
    setBusy(true);
    try {
      const token = await getIdToken();
      await fetch(`/api/constituency/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          status: 'resolved',
          responseNotes: `Reviewed and addressed by ${workspace.user.fullName}.`,
        }),
      });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3A]">Committees & Constituency Engagement</h1>
          <p className="text-sm text-[#5A6A82]">
            Oversee standing committees, hearings, and citizen development requests across districts.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E2E6EC] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('committees')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'committees' ? 'bg-[#0B1F3A] text-white' : 'text-[#5A6A82] hover:text-[#0B1F3A]'
            }`}
          >
            Parliamentary Committees ({workspace.committees.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('constituency')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'constituency' ? 'bg-[#0B1F3A] text-white' : 'text-[#5A6A82] hover:text-[#0B1F3A]'
            }`}
          >
            Constituency Desk ({workspace.constituencyCases.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-white border border-[#16A34A]/40 rounded-lg px-4 py-3 text-xs font-medium text-[#0B1F3A] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          <span>{feedback}</span>
        </div>
      )}

      {tab === 'committees' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            {workspace.committees.map((comm) => (
              <div key={comm.id} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6A82]">
                  <span>Chair: {comm.chairperson}</span>
                  <span className="font-mono tabular-nums">
                    Next Hearing: {comm.nextHearingDate} · {comm.memberCount} Members
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#0B1F3A]">{comm.name}</h2>
                <p className="text-sm text-[#4B5B75]">{comm.mandate}</p>
                <div className="pt-3 border-t border-[#E2E6EC] grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-[#6E7F99] block">Active Inquiries</span>
                    <span className="font-mono tabular-nums font-bold text-[#0B1F3A]">
                      {comm.activeInvestigations}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6E7F99] block">Recommendations</span>
                    <span className="font-mono tabular-nums font-bold text-[#0B1F3A]">
                      {comm.recommendationsCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6E7F99] block">Implementation Rate</span>
                    <span className="font-mono tabular-nums font-bold text-[#16A34A]">
                      {comm.implementationRate}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateCommittee}
            className="lg:col-span-4 bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-4 self-start"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#B4832C]" />
              <h3 className="text-sm font-bold text-[#0B1F3A]">Establish Committee</h3>
            </div>
            <input
              type="text"
              required
              value={commName}
              onChange={(e) => setCommName(e.target.value)}
              placeholder="Committee Title..."
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <textarea
              required
              rows={3}
              value={commMandate}
              onChange={(e) => setCommMandate(e.target.value)}
              placeholder="Oversight mandate & legislative jurisdiction..."
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <div>
              <label className="block text-xs font-medium text-[#5A6A82] mb-1">Next Scheduled Hearing</label>
              <input
                type="date"
                value={commHearing}
                onChange={(e) => setCommHearing(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 px-4 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Committee</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            {workspace.constituencyCases.map((c) => (
              <div key={c.id} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6A82]">
                  <span className="font-mono font-semibold text-[#8A631E]">
                    {c.ticketCode} · {c.district}, {c.province}
                  </span>
                  <span className="font-semibold text-[#0B1F3A] capitalize">{c.status.replace('_', ' ')}</span>
                </div>
                <h2 className="text-base font-bold text-[#0B1F3A]">{c.subject}</h2>
                <p className="text-sm text-[#4B5B75]">{c.details}</p>
                {c.responseNotes && (
                  <p className="text-xs bg-[#F6F7F9] border border-[#E2E6EC] rounded-md p-2.5 text-[#3B4C66]">
                    <span className="font-semibold text-[#0B1F3A]">Official Action: </span>
                    {c.responseNotes}
                  </p>
                )}
                <div className="pt-2 border-t border-[#E2E6EC] flex items-center justify-between text-xs text-[#5A6A82]">
                  <span>
                    Citizen: {c.citizenName} · Assigned: {c.assignedMp}
                  </span>
                  {c.status !== 'resolved' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleResolveCase(c.id)}
                      className="font-semibold text-[#0B1F3A] hover:text-[#16A34A] cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateCase}
            className="lg:col-span-4 bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3 self-start"
          >
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#B4832C]" />
              <h3 className="text-sm font-bold text-[#0B1F3A]">Log Constituency Case</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="District"
                className="px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
              <input
                type="text"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                placeholder="Province"
                className="px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
            </div>
            <input
              type="text"
              value={citizenName}
              onChange={(e) => setCitizenName(e.target.value)}
              placeholder="Citizen or Cooperative Name"
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            >
              <option value="concern">Citizen Concern / Complaint</option>
              <option value="development_request">Community Development Request</option>
              <option value="appointment">Constituent Appointment</option>
              <option value="petition">Public Consultation Petition</option>
            </select>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject..."
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Case background and action needed..."
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <label className="flex items-center gap-2 text-xs text-[#0B1F3A] cursor-pointer">
              <input
                type="checkbox"
                checked={isPublicPetition}
                onChange={(e) => setIsPublicPetition(e.target.checked)}
              />
              <span>Publish on Public Transparency Portal</span>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 px-4 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] cursor-pointer"
            >
              Register Case
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
