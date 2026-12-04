import React, { useState } from 'react';
import { Building2, CheckCircle2, Download, KeyRound, Landmark, ShieldCheck } from 'lucide-react';
import { WorkspaceState } from '../types/parliament.ts';
import { downloadCsvReport, downloadExcelXmlReport, printOfficialReport } from '../utils/exportReports.ts';

interface FinanceSecurityAdminViewProps {
  mode: 'finance_security' | 'reports_admin';
  workspace: WorkspaceState;
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
}

export function FinanceSecurityAdminView({
  mode,
  workspace,
  getIdToken,
  onRefresh,
}: FinanceSecurityAdminViewProps) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mfaCode, setMfaCode] = useState('');

  const [finCategory, setFinCategory] = useState('travel_authorization');
  const [finDesc, setFinDesc] = useState('');
  const [finDept, setFinDept] = useState('Directorate of Parliamentary Services');
  const [finAmount, setFinAmount] = useState('4500000');

  const [pCode, setPCode] = useState('');
  const [pName, setPName] = useState('');
  const [pCountry, setPCountry] = useState('');
  const [pChamber, setPChamber] = useState('Bicameral Parliament');
  const [pTier, setPTier] = useState('Sovereign National Enterprise');
  const [pSeats, setPSeats] = useState('120');

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/auth/mfa-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ code: mfaCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'MFA failed');
      setMfaCode('');
      setNotice('Multi-Factor Authentication verified for current chamber session.');
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'MFA verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateFinance = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          parliamentId: workspace.activeParliament?.id,
          category: finCategory,
          description: finDesc,
          department: finDept,
          amountRwf: Number(finAmount),
        }),
      });
      if (!res.ok) throw new Error('Failed to create financial request');
      setFinDesc('');
      setNotice('Financial authorization request logged.');
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  const handleApproveFinance = async (id: number) => {
    setBusy(true);
    try {
      const token = await getIdToken();
      await fetch(`/api/finance/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: 'approved' }),
      });
      setNotice('Budgetary authorization approved and signed.');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateParliament = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/parliaments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          code: pCode,
          name: pName,
          country: pCountry,
          chamberType: pChamber,
          licenseTier: pTier,
          seatCount: Number(pSeats),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to provision institution');
      setPCode('');
      setPName('');
      setPCountry('');
      setNotice(`Provisioned ${data.parliament.name} tenant.`);
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Provisioning failed');
    } finally {
      setBusy(false);
    }
  };

  const exportLegislativeExcel = () => {
    downloadExcelXmlReport(
      'parliamentarian-pro-legislative-report',
      'Legislation',
      ['Bill Code', 'Title', 'Category', 'Stage', 'Sponsor', 'Human Reviewed'],
      workspace.bills.map((b) => [
        b.billCode,
        b.title,
        b.category,
        b.stage,
        b.sponsorName,
        b.aiReviewedByHuman ? 'Yes' : 'Pending',
      ])
    );
  };

  const exportVotingCsv = () => {
    downloadCsvReport(
      'parliamentarian-pro-voting-audit',
      ['Motion', 'Voting Rule', 'Status', 'Total Ballots', 'Yes', 'No', 'Abstain'],
      workspace.voteSessions.map((vs) => {
        const casts = workspace.voteCasts.filter((c) => c.voteSessionId === vs.id);
        return [
          vs.motionTitle,
          vs.votingRule,
          vs.status,
          casts.length,
          casts.filter((c) => c.choice === 'yes').length,
          casts.filter((c) => c.choice === 'no').length,
          casts.filter((c) => c.choice === 'abstain').length,
        ];
      })
    );
  };

  const exportBudgetExcel = () => {
    downloadExcelXmlReport(
      'parliamentarian-pro-financial-report',
      'Budget & Allowances',
      ['Reference', 'Category', 'Department', 'Description', 'Amount (RWF)', 'Status', 'Approved By'],
      workspace.financialRecords.map((f) => [
        f.refCode,
        f.category,
        f.department,
        f.description,
        f.amountRwf,
        f.status,
        f.approvedBy || 'Pending',
      ])
    );
  };

  if (mode === 'reports_admin') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0B1F3A]">Reports, Analytics & Multi-Parliament SaaS Admin</h1>
            <p className="text-sm text-[#5A6A82]">
              Download official Excel & CSV reports, generate printable PDF records, and manage licensed parliamentary institutions.
            </p>
          </div>
          <button
            type="button"
            onClick={printOfficialReport}
            className="px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] whitespace-nowrap cursor-pointer"
          >
            Print / Save Official PDF Report
          </button>
        </div>

        {notice && (
          <div className="bg-white border border-[#16A34A]/40 rounded-lg px-4 py-3 text-xs font-medium text-[#0B1F3A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="bg-white border border-[#DC2626]/40 rounded-lg px-4 py-3 text-xs text-[#DC2626]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0B1F3A]">Legislative Progress Report</h2>
            <p className="text-xs text-[#5A6A82]">
              Covers {workspace.bills.length} bills, stages, sponsorships, and human review sign-offs.
            </p>
            <button
              type="button"
              onClick={exportLegislativeExcel}
              className="w-full py-2 px-3 text-xs font-semibold bg-[#F6F7F9] text-[#0B1F3A] border border-[#D4DAE3] rounded-md hover:bg-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#B4832C]" />
              <span>Download Excel (.xls)</span>
            </button>
          </div>

          <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0B1F3A]">Voting & Attendance Audit</h2>
            <p className="text-xs text-[#5A6A82]">
              Covers {workspace.voteSessions.length} voting motions and {workspace.sessions.length} sittings.
            </p>
            <button
              type="button"
              onClick={exportVotingCsv}
              className="w-full py-2 px-3 text-xs font-semibold bg-[#F6F7F9] text-[#0B1F3A] border border-[#D4DAE3] rounded-md hover:bg-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#B4832C]" />
              <span>Download CSV Ledger</span>
            </button>
          </div>

          <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0B1F3A]">Budget & Allowance Utilization</h2>
            <p className="text-xs text-[#5A6A82]">
              Covers {workspace.financialRecords.length} approved and pending expenditure records.
            </p>
            <button
              type="button"
              onClick={exportBudgetExcel}
              className="w-full py-2 px-3 text-xs font-semibold bg-[#F6F7F9] text-[#0B1F3A] border border-[#D4DAE3] rounded-md hover:bg-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#B4832C]" />
              <span>Download Budget Excel (.xls)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#B4832C]" />
              <h2 className="text-base font-bold text-[#0B1F3A]">Licensed Parliamentary Tenants</h2>
            </div>

            <div className="divide-y divide-[#E2E6EC]">
              {workspace.parliaments.map((p) => (
                <div key={p.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#8A631E]">
                      {p.code} · {p.country}
                    </p>
                    <p className="text-sm font-bold text-[#0B1F3A]">{p.name}</p>
                    <p className="text-xs text-[#5A6A82]">
                      {p.chamberType} · {p.licenseTier}
                    </p>
                  </div>
                  <div className="text-right text-xs font-mono tabular-nums">
                    <span className="font-semibold text-[#0B1F3A] block">{p.seatCount} seats</span>
                    <span className="text-[#5A6A82]">{p.languages}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateParliament}
            className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-3 self-start"
          >
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[#B4832C]" />
              <h3 className="text-sm font-bold text-[#0B1F3A]">Provision Partner Parliament</h3>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={pCode}
                onChange={(e) => setPCode(e.target.value)}
                placeholder="Code (e.g. KEN-PARL)"
                className="px-3 py-2 text-xs font-mono bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
              <input
                type="text"
                required
                value={pCountry}
                onChange={(e) => setPCountry(e.target.value)}
                placeholder="Country / Region"
                className="px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
            </div>
            <input
              type="text"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Official Legislature Name"
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={pChamber}
                onChange={(e) => setPChamber(e.target.value)}
                className="px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
              <input
                type="number"
                value={pSeats}
                onChange={(e) => setPSeats(e.target.value)}
                placeholder="Seat count"
                className="px-3 py-2 text-xs font-mono bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
              />
            </div>
            <select
              value={pTier}
              onChange={(e) => setPTier(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            >
              <option value="Sovereign National Enterprise">Sovereign National Enterprise</option>
              <option value="Regional Multilateral License">Regional Multilateral License</option>
              <option value="Institutional Sandbox">Institutional Sandbox</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 px-4 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] cursor-pointer"
            >
              Provision Institution
            </button>
          </form>
        </div>
      </div>
    );
  }

  const totalBudgetRwf = workspace.financialRecords.reduce((acc, r) => acc + r.amountRwf, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#0B1F3A]">Financial Administration & Enterprise Security</h1>
        <p className="text-sm text-[#5A6A82]">
          Operational budgets, travel & allowance approvals, MFA verification, and tamper-evident audit logs.
        </p>
      </div>

      {notice && (
        <div className="bg-white border border-[#16A34A]/40 rounded-lg px-4 py-3 text-xs font-medium text-[#0B1F3A] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="bg-white border border-[#DC2626]/40 rounded-lg px-4 py-3 text-xs text-[#DC2626]">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3A]">
            <KeyRound className="w-4 h-4 text-[#B4832C]" />
            <span>Multi-Factor Session Verification (MFA)</span>
          </div>
          <p className="text-xs text-[#5A6A82]">
            {workspace.user.mfaVerified
              ? 'MFA status: Verified for current session. Auto-expiration enforced after 30 minutes idle.'
              : 'Enter a 6-digit authenticator code (e.g. 482910) to elevate session cryptographic verification.'}
          </p>
        </div>

        {!workspace.user.mfaVerified ? (
          <form onSubmit={handleVerifyMfa} className="flex items-center gap-2 shrink-0">
            <input
              type="text"
              maxLength={6}
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
              placeholder="6-digit code"
              className="w-32 px-3 py-2 text-xs font-mono bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md cursor-pointer"
            >
              Verify MFA
            </button>
          </form>
        ) : (
          <span className="text-xs font-semibold text-[#16A34A] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Session Hardware-Verified
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A]">Operational Budgets, Travel & Procurement</h2>
              <p className="text-xs text-[#5A6A82]">
                Total Tracked Allocations:{' '}
                <span className="font-mono tabular-nums font-semibold text-[#0B1F3A]">
                  {totalBudgetRwf.toLocaleString()} RWF
                </span>
              </p>
            </div>
          </div>

          {workspace.financialRecords.length > 0 ? (
            <div className="divide-y divide-[#E2E6EC]">
              {workspace.financialRecords.map((rec) => (
                <div key={rec.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-mono text-[#8A631E]">
                      {rec.refCode} · {rec.category.replace('_', ' ')} · {rec.department}
                    </p>
                    <p className="text-sm font-semibold text-[#0B1F3A]">{rec.description}</p>
                    <p className="text-xs text-[#5A6A82]">Requested by {rec.requestedBy}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="text-sm font-mono tabular-nums font-bold text-[#0B1F3A]">
                      {rec.amountRwf.toLocaleString()} RWF
                    </p>
                    {rec.status === 'pending_approval' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApproveFinance(rec.id)}
                        className="text-xs font-semibold text-[#8A631E] hover:text-[#0B1F3A] cursor-pointer"
                      >
                        Approve Expenditure
                      </button>
                    ) : (
                      <p className="text-xs font-medium text-[#16A34A] capitalize">
                        {rec.status} {rec.approvedBy ? `· ${rec.approvedBy}` : ''}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#5A6A82]">
              Financial ledgers are restricted to Presiding Officers, Clerks, Committee Chairs, and Administrators.
            </p>
          )}
        </div>

        <form
          onSubmit={handleCreateFinance}
          className="lg:col-span-4 bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3 self-start"
        >
          <h3 className="text-sm font-bold text-[#0B1F3A]">Submit Budget / Travel Request</h3>
          <select
            value={finCategory}
            onChange={(e) => setFinCategory(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
          >
            <option value="operational_budget">Operational Budget</option>
            <option value="travel_authorization">Travel Authorization</option>
            <option value="official_allowance">Official Allowance</option>
            <option value="procurement">Procurement Record</option>
          </select>
          <input
            type="text"
            value={finDept}
            onChange={(e) => setFinDept(e.target.value)}
            placeholder="Department"
            className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
          />
          <input
            type="number"
            required
            value={finAmount}
            onChange={(e) => setFinAmount(e.target.value)}
            placeholder="Amount (RWF)"
            className="w-full px-3 py-2 text-xs font-mono bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
          />
          <textarea
            required
            rows={3}
            value={finDesc}
            onChange={(e) => setFinDesc(e.target.value)}
            placeholder="Purpose & justification..."
            className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2 px-4 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] cursor-pointer"
          >
            Submit Authorization Request
          </button>
        </form>
      </div>

      <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A]">Tamper-Evident Security & Audit Logs</h2>
            <p className="text-xs text-[#5A6A82]">
              Cryptographically hashed institutional access, voting, and human-review trail.
            </p>
          </div>
          <ShieldCheck className="w-5 h-5 text-[#B4832C]" />
        </div>

        {workspace.auditLogs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[#5A6A82] border-b border-[#E2E6EC]">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Action</th>
                  <th className="py-2 pr-4 font-semibold">Actor</th>
                  <th className="py-2 pr-4 font-semibold">Role</th>
                  <th className="py-2 pr-4 font-semibold">Resource</th>
                  <th className="py-2 font-semibold text-right">Integrity Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                {workspace.auditLogs.slice(0, 12).map((log) => (
                  <tr key={log.id} className="hover:bg-[#F6F7F9]">
                    <td className="py-2.5 pr-4 font-mono font-medium text-[#0B1F3A]">{log.action}</td>
                    <td className="py-2.5 pr-4 text-[#42526B]">{log.actorEmail}</td>
                    <td className="py-2.5 pr-4 text-[#5A6A82]">{log.actorRole}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#8A631E]">{log.resourceRef}</td>
                    <td className="py-2.5 font-mono text-right text-[#5A6A82]">{log.integrityHash}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[#5A6A82]">
            Audit logs are restricted to Speaker, Clerk, Legal Advisor, and Administrator roles.
          </p>
        )}
      </div>
    </div>
  );
}
