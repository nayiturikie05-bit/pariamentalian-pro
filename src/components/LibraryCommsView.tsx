import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Lock, Mail, Search, Video } from 'lucide-react';
import { WorkspaceState } from '../types/parliament.ts';

interface LibraryCommsViewProps {
  workspace: WorkspaceState;
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
}

export function LibraryCommsView({ workspace, getIdToken, onRefresh }: LibraryCommsViewProps) {
  const [tab, setTab] = useState<'library' | 'comms'>('library');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [videoSessionActive, setVideoSessionActive] = useState(false);

  const [docCode, setDocCode] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('research_brief');
  const [docContent, setDocContent] = useState('');

  const [recipientGroup, setRecipientGroup] = useState('All Members (Deputies & Senators)');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [priority, setPriority] = useState<'standard' | 'official_announcement' | 'emergency'>('official_announcement');

  const filteredDocs = workspace.libraryDocuments.filter((d) => {
    const hay = `${d.docCode} ${d.title} ${d.docType} ${d.excerpt}`.toLowerCase();
    return !search.trim() || hay.includes(search.toLowerCase());
  });

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docContent.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          parliamentId: workspace.activeParliament?.id,
          docCode,
          title: docTitle,
          docType,
          content: docContent,
        }),
      });
      if (!res.ok) throw new Error('Archive failed');
      setDocCode('');
      setDocTitle('');
      setDocContent('');
      setNotice('Document archived in Parliamentary Digital Library.');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgSubject.trim() || !msgBody.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          parliamentId: workspace.activeParliament?.id,
          recipientGroup,
          subject: msgSubject,
          body: msgBody,
          priority,
        }),
      });
      if (!res.ok) throw new Error('Dispatch failed');
      setMsgSubject('');
      setMsgBody('');
      setNotice('Parliamentary dispatch transmitted and logged.');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3A]">Parliamentary Library & Official Communications</h1>
          <p className="text-sm text-[#5A6A82]">
            Constitution, Hansard verbatim archives, legal research, internal dispatches, and secure briefing rooms.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E2E6EC] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('library')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'library' ? 'bg-[#0B1F3A] text-white' : 'text-[#5A6A82] hover:text-[#0B1F3A]'
            }`}
          >
            Digital Library ({workspace.libraryDocuments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('comms')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'comms' ? 'bg-[#0B1F3A] text-white' : 'text-[#5A6A82] hover:text-[#0B1F3A]'
            }`}
          >
            Dispatches & Video ({workspace.messages.length})
          </button>
        </div>
      </div>

      {notice && (
        <div className="bg-white border border-[#16A34A]/40 rounded-lg px-4 py-3 text-xs font-medium text-[#0B1F3A] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          <span>{notice}</span>
        </div>
      )}

      {tab === 'library' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6E7F99] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Constitution, Hansard records, statutes, or research briefs..."
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-[#E2E6EC] rounded-lg"
              />
            </div>

            <div className="space-y-3">
              {filteredDocs.map((doc) => (
                <div key={doc.id} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6A82]">
                    <span className="font-mono font-semibold text-[#8A631E]">
                      {doc.docCode} · {doc.docType.replace('_', ' ')} · {doc.year}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {doc.isConfidential && <Lock className="w-3 h-3 text-[#DC2626]" />}
                      <span>{doc.language}</span>
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#0B1F3A]">{doc.title}</h2>
                  <p className="text-xs text-[#4B5B75] leading-relaxed">{doc.excerpt}</p>
                  <p className="text-xs text-[#3B4C66] bg-[#F6F7F9] border border-[#E2E6EC] rounded-md p-3">
                    {doc.content}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleAddDocument}
            className="lg:col-span-4 bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3 self-start"
          >
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#B4832C]" />
              <h3 className="text-sm font-bold text-[#0B1F3A]">Archive New Publication</h3>
            </div>
            <input
              type="text"
              value={docCode}
              onChange={(e) => setDocCode(e.target.value)}
              placeholder="Document Code (e.g. STAT-2026-14)"
              className="w-full px-3 py-2 text-xs font-mono bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <input
              type="text"
              required
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Publication Title"
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            >
              <option value="constitution">Constitutional Text</option>
              <option value="statute">Enacted Statute</option>
              <option value="hansard">Hansard Proceedings</option>
              <option value="research_brief">Research Brief</option>
              <option value="committee_report">Committee Report</option>
            </select>
            <textarea
              required
              rows={4}
              value={docContent}
              onChange={(e) => setDocContent(e.target.value)}
              placeholder="Document full text or verbatim excerpt..."
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 px-4 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] cursor-pointer"
            >
              Archive to Digital Library
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#0B1F3A] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E9C982]">
                  <Video className="w-4 h-4" />
                  <span>Encrypted Committee Video Conferencing</span>
                </div>
                <p className="text-sm font-semibold">
                  {videoSessionActive
                    ? 'Room Active: Joint Constitutional Committee Briefing (Kigali / Virtual)'
                    : 'Secure Chamber Briefing Room Ready'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVideoSessionActive(!videoSessionActive)}
                className="px-4 py-2 text-xs font-semibold bg-[#C99A3B] text-[#0B1F3A] rounded-md hover:bg-[#D8AD53] whitespace-nowrap cursor-pointer"
              >
                {videoSessionActive ? 'Leave Briefing Room' : 'Join Committee Video Room'}
              </button>
            </div>

            {workspace.messages.map((m) => (
              <div key={m.id} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6A82]">
                  <span>
                    From: <strong className="text-[#0B1F3A]">{m.senderName}</strong> → {m.recipientGroup}
                  </span>
                  <span
                    className={`font-semibold capitalize ${
                      m.priority === 'emergency' ? 'text-[#DC2626]' : 'text-[#8A631E]'
                    }`}
                  >
                    {m.priority.replace('_', ' ')}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#0B1F3A]">{m.subject}</h2>
                <p className="text-sm text-[#4B5B75] leading-relaxed">{m.body}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSendMessage}
            className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3 self-start"
          >
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#B4832C]" />
              <h3 className="text-sm font-bold text-[#0B1F3A]">Send Parliamentary Dispatch</h3>
            </div>
            <select
              value={recipientGroup}
              onChange={(e) => setRecipientGroup(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            >
              <option value="All Members (Deputies & Senators)">All Members (Deputies & Senators)</option>
              <option value="Presiding Officers & Clerks">Presiding Officers & Clerks</option>
              <option value="Budget & Finance Members">Budget & Finance Members</option>
              <option value="Legal Advisors & Researchers">Legal Advisors & Researchers</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'standard' | 'official_announcement' | 'emergency')}
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            >
              <option value="standard">Standard Internal Memo</option>
              <option value="official_announcement">Official Parliamentary Announcement</option>
              <option value="emergency">Emergency Parliamentary Alert</option>
            </select>
            <input
              type="text"
              required
              value={msgSubject}
              onChange={(e) => setMsgSubject(e.target.value)}
              placeholder="Dispatch subject..."
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <textarea
              required
              rows={4}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Official notice or meeting invitation..."
              className="w-full px-3 py-2 text-xs bg-[#F6F7F9] border border-[#D4DAE3] rounded-md"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 px-4 text-xs font-semibold bg-[#0B1F3A] text-white rounded-md hover:bg-[#16345E] cursor-pointer"
            >
              Transmit Secure Dispatch
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
