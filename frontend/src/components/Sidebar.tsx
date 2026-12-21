import { useMemo, useState } from "react";
import { Check, FolderKanban, MessageSquare, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { Conversation } from "../types";
import Logo from "./Logo";

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
}

export default function Sidebar({ conversations, activeId, onSelect, onNew, onDelete, onRename }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => conversations.filter((c) => c.title.toLowerCase().includes(query.toLowerCase())), [conversations, query]);

  const startEdit = (c: Conversation) => { setEditing(c.id); setDraft(c.title); setConfirmId(null); };
  const commit = () => { if (editing && draft.trim()) onRename(editing, draft.trim()); setEditing(null); };

  return (
    <div className="flex h-full w-[284px] flex-col border-r border-white/[0.07] bg-[#090d15]">
      <div className="px-5 pt-5">
        <div className="flex items-center gap-3">
          <Logo size={35} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2"><span className="text-[17px] font-semibold tracking-tight text-white">Nexora</span><span className="rounded-full border border-cyan-300/20 bg-cyan-300/[0.07] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[.14em] text-cyan-200">AI</span></div>
            <p className="mt-0.5 text-[10px] tracking-[.12em] text-slate-500">PERSONAL INTELLIGENCE</p>
          </div>
        </div>
        <div className="mt-7 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-300/20 to-blue-500/20 text-cyan-200"><FolderKanban size={16} /></div>
            <div className="min-w-0"><p className="text-[11px] font-medium text-slate-300">MY WORKSPACE</p><p className="mt-0.5 truncate text-xs text-slate-500">Personal AI project</p></div>
            <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
          </div>
        </div>
      </div>

      <div className="px-4 pt-5">
        <button onClick={onNew} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-3 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_8px_24px_rgba(34,211,238,.12)] transition hover:brightness-110">
          <Plus size={16} strokeWidth={2.5} /> New conversation
        </button>
      </div>

      <div className="px-4 pt-6">
        <div className="mb-2 flex items-center justify-between px-1"><span className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">Project chats</span><span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-slate-500">{conversations.length}</span></div>
        <label className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-2 text-slate-500 focus-within:border-cyan-300/30">
          <Search size={13} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search conversations" className="w-full bg-transparent text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none" />
        </label>
      </div>

      <nav className="mt-2 flex-1 overflow-y-auto px-3 pb-3" aria-label="Project chats">
        {filtered.length === 0 && <p className="px-2 py-4 text-xs leading-5 text-slate-600">{query ? "No matching chats." : "Your project chats will appear here."}</p>}
        {filtered.map((c) => {
          const isActive = c.id === activeId;
          return <div key={c.id} className={`group mb-1 flex items-center rounded-xl border transition ${isActive ? "border-cyan-200/10 bg-gradient-to-r from-cyan-300/[0.09] to-blue-400/[0.035]" : "border-transparent hover:bg-white/[0.035]"}`}>
            {editing === c.id ? <div className="flex w-full items-center gap-1 px-2 py-2"><input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditing(null); }} className="min-w-0 flex-1 rounded bg-[#101723] px-2 py-1 text-xs text-white focus:outline-none" aria-label="Chat title" /><button onClick={commit} aria-label="Save title" className="p-1 text-slate-400 hover:text-cyan-200"><Check size={14} /></button><button onClick={() => setEditing(null)} aria-label="Cancel" className="p-1 text-slate-500"><X size={14} /></button></div>
            : confirmId === c.id ? <div className="flex w-full items-center justify-between gap-2 px-3 py-2 text-xs"><span className="text-slate-400">Delete this chat?</span><span className="flex gap-1"><button onClick={() => { onDelete(c.id); setConfirmId(null); }} className="rounded px-2 py-1 text-rose-300 hover:bg-rose-400/10">Delete</button><button onClick={() => setConfirmId(null)} className="rounded px-2 py-1 text-slate-400 hover:text-white">Cancel</button></span></div>
            : <><button onClick={() => onSelect(c.id)} className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left" title={c.title}><MessageSquare size={14} className={isActive ? "shrink-0 text-cyan-200" : "shrink-0 text-slate-600"} /><span className={`truncate text-xs ${isActive ? "font-medium text-slate-100" : "text-slate-400 group-hover:text-slate-200"}`}>{c.title}</span></button><div className="flex pr-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100"><button onClick={() => startEdit(c)} aria-label={`Rename ${c.title}`} className="p-1.5 text-slate-500 hover:text-white"><Pencil size={12} /></button><button onClick={() => setConfirmId(c.id)} aria-label={`Delete ${c.title}`} className="p-1.5 text-slate-500 hover:text-rose-300"><Trash2 size={12} /></button></div></>}
          </div>;
        })}
      </nav>

      <div className="m-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
        <div className="flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full bg-cyan-300/10 text-[10px] font-semibold text-cyan-200">N</span><span className="text-xs font-medium text-slate-300">Nexora assistant</span><span className="ml-auto rounded-full border border-emerald-300/10 bg-emerald-300/[0.06] px-1.5 py-0.5 text-[9px] text-emerald-300">READY</span></div>
        <p className="mt-2 text-[10px] leading-4 text-slate-600">Chat and PDF knowledge in one workspace.</p>
      </div>
    </div>
  );
}
