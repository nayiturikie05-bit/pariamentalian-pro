import React, { useState } from 'react';
import { Calendar, CheckCircle2, Lock, Plus, ShieldCheck, Vote } from 'lucide-react';
import { WorkspaceState } from '../types/parliament.ts';

interface SessionsVotingViewProps {
  workspace: WorkspaceState;
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
}

export function SessionsVotingView({ workspace, getIdToken, onRefresh }: SessionsVotingViewProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [showNewSession, setShowNewSession] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionDate, setSessionDate] = useState('2026-11-28');
  const [startTime, setStartTime] = useState('10:00 CAT');
  const [agenda, setAgenda] = useState('');

  const [showNewVote, setShowNewVote] = useState(false);
  const [motionTitle, setMotionTitle] = useState('');
  const [motionDesc, setMotionDesc] = useState('');
  const [votingRule, setVotingRule] = useState<'simple_majority' | 'two_thirds_supermajority'>('simple_majority');

  const canOpenVote = ['speaker', 'deputy_speaker', 'clerk', 'admin', 'super_admin'].includes(workspace.user.role);
  const canCastVote = ['speaker', 'deputy_speaker', 'mp', 'senator', 'committee_chair', 'committee_member'].includes(
    workspace.user.role
  );

  const handleScheduleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          parliamentId: workspace.activeParliament?.id,
          title: sessionTitle,
          chamber: workspace.user.chamber,
          sessionDate,
          startTime,
          agenda,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to schedule session');
      setShowNewSession(false);
      setSessionTitle('');
      setAgenda('');
      setStatusMessage('Plenary sitting scheduled and circulated to members.');
      await onRefresh();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to schedule session.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckIn = async (sessionId: number) => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/sessions/${sessionId}/attendance`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Attendance failed');
      setStatusMessage('Digital attendance roll call confirmed.');
      await onRefresh();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Attendance already recorded.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenVote = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          parliamentId: workspace.activeParliament?.id,
          motionTitle,
          description: motionDesc,
          votingRule,
          sessionId: workspace.sessions[0]?.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to open vote');
      setShowNewVote(false);
      setMotionTitle('');
      setMotionDesc('');
      setStatusMessage('Electronic voting chamber opened for authorized floor ballots.');
      await onRefresh();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Error opening vote.');
    } finally {
      setBusy(false);
    }
  };

  const handleCastBallot = async (voteSessionId: number, choice: 'yes' | 'no' | 'abstain') => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/votes/${voteSessionId}/cast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ choice }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ballot rejected');
      setStatusMessage(`Ballot recorded (${choice.toUpperCase()}). Verification hash: ${data.voteCast.castHash}`);
      await onRefresh();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to cast ballot.');
    } finally {
      setBusy(false);
    }
  };

  const handleCloseVote = async (voteSessionId: number) => {
    setBusy(true);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/votes/${voteSessionId}/close`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Unable to close vote.');
      setStatusMessage('Voting session sealed and added to permanent parliamentary records.');
      await onRefresh();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to close vote.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3A]">Parliamentary Sessions & Electronic Voting</h1>
          <p className="text-sm text-[#5A6A82]">
            Manage plenary sittings, digital attendance quorum, and tamper-evident electronic floor voting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowNewSession(!showNewSession)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#F6F7F9] text-[#0B1F3A] border border-[#D4DAE3] rounded-md hover:bg-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Schedule Sitting</span>
          </button>
          {canOpenVote && (
            <button
              type="button"
              onClick={() => setShowNewVote(!showNewVote)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] cursor-pointer"
            >
              <Vote className="w-3.5 h-3.5 text-[#C99A3B]" />
              <span>Open E-Vote Motion</span>
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div className="bg-white border border-[#16A34A]/40 rounded-lg px-4 py-3 text-xs font-medium text-[#0B1F3A] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="bg-white border border-[#DC2626]/40 rounded-lg px-4 py-3 text-xs font-medium text-[#DC2626]">
          {errorMessage}
        </div>
      )}

      {showNewSession && (
        <form onSubmit={handleScheduleSession} className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0B1F3A]">Schedule Plenary Sitting</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              required
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              placeholder="Sitting Title (e.g., Plenary Sitting No. 15)"
              className="md:col-span-2 px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <input
              type="date"
              required
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <input
              type="text"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
          </div>
          <textarea
            rows={2}
            value={agenda}
            onChange={(e) => setAgenda(e.target.value)}
            placeholder="Order paper & plenary agenda items..."
            className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md cursor-pointer"
          >
            Confirm Sitting Schedule
          </button>
        </form>
      )}

      {showNewVote && (
        <form onSubmit={handleOpenVote} className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0B1F3A]">Open Electronic Voting Session</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={motionTitle}
              onChange={(e) => setMotionTitle(e.target.value)}
              placeholder="Motion Title..."
              className="md:col-span-2 px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <select
              value={votingRule}
              onChange={(e) => setVotingRule(e.target.value as 'simple_majority' | 'two_thirds_supermajority')}
              className="px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            >
              <option value="simple_majority">Simple Majority (&gt;50%)</option>
              <option value="two_thirds_supermajority">Organic Two-Thirds (2/3)</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={motionDesc}
            onChange={(e) => setMotionDesc(e.target.value)}
            placeholder="Motion legal description..."
            className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md cursor-pointer"
          >
            Open Chamber Ballot
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
            <Vote className="w-4 h-4 text-[#B4832C]" />
            <span>Electronic Voting Chamber</span>
          </h2>

          {workspace.voteSessions.map((vs) => {
            const casts = workspace.voteCasts.filter((c) => c.voteSessionId === vs.id);
            const yes = casts.filter((c) => c.choice === 'yes').length;
            const no = casts.filter((c) => c.choice === 'no').length;
            const abstain = casts.filter((c) => c.choice === 'abstain').length;
            const total = Math.max(yes + no + abstain, 1);
            const myCast = casts.find((c) => c.voterUid === workspace.user.uid);

            return (
              <div key={vs.id} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between text-xs text-[#5A6A82]">
                  <span className="font-mono font-semibold text-[#8A631E]">
                    {vs.votingRule === 'two_thirds_supermajority' ? '2/3 Supermajority Rule' : 'Simple Majority Rule'}
                  </span>
                  <span className={`font-semibold ${vs.status === 'open' ? 'text-[#16A34A]' : 'text-[#5A6A82]'}`}>
                    {vs.status === 'open' ? 'Open for Ballots' : 'Closed & Sealed'}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#0B1F3A]">{vs.motionTitle}</h3>
                  <p className="text-xs text-[#4B5B75] mt-1 leading-relaxed">{vs.description}</p>
                </div>

                <div className="space-y-2">
                  <div className="h-2.5 bg-[#ECEFF4] rounded-full overflow-hidden flex">
                    <div className="bg-[#16A34A] h-full" style={{ width: `${(yes / total) * 100}%` }} />
                    <div className="bg-[#DC2626] h-full" style={{ width: `${(no / total) * 100}%` }} />
                    <div className="bg-[#94A3B8] h-full" style={{ width: `${(abstain / total) * 100}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#3B4C66]">
                    <span>YES: {yes}</span>
                    <span>NO: {no}</span>
                    <span>ABSTAIN: {abstain}</span>
                    <span>TOTAL: {casts.length}</span>
                  </div>
                </div>

                {myCast ? (
                  <div className="bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg px-3.5 py-2.5 text-xs flex items-center justify-between">
                    <span className="font-semibold text-[#0B1F3A] inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                      Ballot Recorded: {myCast.choice.toUpperCase()}
                    </span>
                    <span className="font-mono text-[11px] text-[#5A6A82]">Hash: {myCast.castHash}</span>
                  </div>
                ) : vs.status === 'open' ? (
                  canCastVote ? (
                    <div className="grid grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleCastBallot(vs.id, 'yes')}
                        className="py-2 px-3 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16A34A] transition-colors cursor-pointer"
                      >
                        Vote YES
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleCastBallot(vs.id, 'no')}
                        className="py-2 px-3 text-xs font-semibold bg-[#F6F7F9] text-[#0B1F3A] border border-[#D4DAE3] rounded-md hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                      >
                        Vote NO
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleCastBallot(vs.id, 'abstain')}
                        className="py-2 px-3 text-xs font-semibold bg-[#F6F7F9] text-[#5A6A82] border border-[#D4DAE3] rounded-md hover:bg-white cursor-pointer"
                      >
                        Abstain
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6E7F99] inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      Administrative/Advisory roles cannot cast floor ballots.
                    </p>
                  )
                ) : null}

                {vs.status === 'open' && canOpenVote && (
                  <div className="pt-2 border-t border-[#E2E6EC] flex justify-end">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleCloseVote(vs.id)}
                      className="text-xs font-semibold text-[#8A631E] hover:text-[#0B1F3A] cursor-pointer"
                    >
                      Close & Seal Division Tally
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#B4832C]" />
            <span>Plenary Sittings & Attendance Roll Call</span>
          </h2>

          {workspace.sessions.map((s) => {
            const checkedIn = workspace.attendance.some(
              (a) => a.sessionId === s.id && a.userUid === workspace.user.uid
            );
            return (
              <div key={s.id} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#5A6A82]">
                  <span>{s.chamber} · {s.sessionDate} · {s.startTime}</span>
                  <span className="font-semibold text-[#0B1F3A] capitalize">{s.status}</span>
                </div>
                <h3 className="text-base font-bold text-[#0B1F3A]">{s.title}</h3>
                <p className="text-xs text-[#42526B] whitespace-pre-line leading-relaxed">{s.agenda}</p>
                {s.minutes && (
                  <div className="bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg p-3 text-xs text-[#3B4C66]">
                    <span className="font-semibold text-[#0B1F3A]">Official Minutes: </span>
                    {s.minutes}
                  </div>
                )}
                <div className="pt-2 border-t border-[#E2E6EC] flex items-center justify-between gap-3">
                  <span className="text-xs font-mono tabular-nums text-[#3B4C66]">
                    Present: {s.attendeesPresent} (Quorum: {s.quorumRequired})
                  </span>
                  {checkedIn ? (
                    <span className="text-xs font-semibold text-[#16A34A] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Attendance Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleCheckIn(s.id)}
                      className="px-3.5 py-1.5 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] cursor-pointer"
                    >
                      Register Attendance
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
