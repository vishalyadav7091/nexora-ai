import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { FileUp, PanelLeft, Trash2 } from "lucide-react";
import Sidebar from "./components/Sidebar";
import ChatView from "./components/ChatView";
import Composer from "./components/Composer";
import StatusPill from "./components/StatusPill";
import { useConversations } from "./lib/useConversations";
import { checkHealth, verifyAccessPassword, streamChat, type ApiMessage, listDocuments, uploadDocument, deleteDocument } from "./lib/api";
import { uid } from "./lib/utils";
import type { Message } from "./types";

const toApi = (msgs: Message[]): ApiMessage[] =>
  msgs
    .filter((m) => !m.error && m.content.trim() !== "")
    .map((m) => ({ role: m.role, content: m.content }));

const makeTitle = (text: string) =>
  text.length > 40 ? text.slice(0, 40).trimEnd() + "…" : text;

function speakReply(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const spoken = text
    .replace(/```[\s\S]*?```/g, " Code block omitted. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[*_#>\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!spoken) return;
  const utterance = new SpeechSynthesisUtterance(spoken);
  utterance.lang = /[\u0900-\u097F]/.test(spoken) ? "hi-IN" : "en-IN";
  window.speechSynthesis.speak(utterance);
}

interface RunOptions {
  title: string;
  userMessageId?: string;
  dropIds: string[];
}

function Workspace() {
  const {
    conversations,
    active,
    activeId,
    listState,
    reload,
    setActiveId,
    create,
    patch,
    remove,
    rename,
  } = useConversations();

  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === "undefined" || window.innerWidth >= 768
  );

  const [documents, setDocuments] = useState<Array<{ id: string; name: string }>>([]);
  const [uploading, setUploading] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const loadDocuments = useCallback(async () => {
    try { setDocuments(await listDocuments()); } catch { /* database banner handles connection errors */ }
  }, []);

  useEffect(() => { loadDocuments(); }, [loadDocuments]);

  const uploadPdf = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setDocumentError("");
    try {
      await uploadDocument(file);
      await loadDocuments();
    } catch (err) {
      setDocumentError((err as Error).message || "PDF upload failed.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const removePdf = async (id: string) => {
    try { await deleteDocument(id); await loadDocuments(); }
    catch { setDocumentError("Could not delete PDF."); }
  };

  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [voiceReplies, setVoiceReplies] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [hasProviderKey, setHasProviderKey] = useState<boolean | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refreshHealth = useCallback(async () => {
    setOnline(null);
    const health = await checkHealth();
    setOnline(health.online);
    setProvider(health.provider ?? null);
    setModel(health.model ?? null);
    setHasProviderKey(health.hasKey ?? null);
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  // Streams a reply for `history` into conversation `id`. The backend saves it.
  const run = useCallback(
    async (id: string, history: Message[], opts: RunOptions) => {
      const reply: Message = { id: uid(), role: "assistant", content: "", createdAt: Date.now() };
      patch(id, (c) => ({ ...c, messages: [...history, reply], updatedAt: Date.now() }));

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setStreamingId(reply.id);

      const update = (fn: (m: Message) => Message) =>
        patch(id, (c) => ({
          ...c,
          messages: c.messages.map((m) => (m.id === reply.id ? fn(m) : m)),
        }));

      try {
        let completedText = "";
        await streamChat(
          {
            conversation_id: id,
            title: opts.title,
            messages: toApi(history),
            user_message_id: opts.userMessageId,
            assistant_message_id: reply.id,
            drop_message_ids: opts.dropIds,
          },
          (token) => {
            completedText += token;
            update((m) => ({ ...m, content: m.content + token }));
          },
          ctrl.signal
        );
        if (voiceReplies && completedText.trim()) speakReply(completedText);
        setOnline(true);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setOnline(false);
          update((m) => ({
            ...m,
            error: true,
            content:
              "Couldn't reach the backend. Make sure it is running on port 8000, then try again.",
          }));
        }
      } finally {
        abortRef.current = null;
        setStreamingId(null);
        patch(id, (c) => ({
          ...c,
          messages: c.messages.filter((m) => m.id !== reply.id || m.content !== ""),
        }));
      }
    },
    [patch, voiceReplies]
  );

  const send = useCallback(
    (text: string) => {
      if (streamingId) return;
      if (active && !active.loaded) return; // chat is still loading
      const id = activeId ?? create();
      const existing = active && active.id === id ? active.messages : [];
      const userMsg: Message = { id: uid(), role: "user", content: text, createdAt: Date.now() };

      let title = active && active.id === id ? active.title : "New chat";
      if (existing.length === 0) {
        title = makeTitle(text);
        patch(id, (c) => ({ ...c, title }));
      }
      run(id, [...existing, userMsg], { title, userMessageId: userMsg.id, dropIds: [] });
    },
    [streamingId, activeId, active, create, patch, run]
  );

  const regenerate = useCallback(() => {
    if (!active || streamingId) return;
    const msgs = [...active.messages];
    const dropIds: string[] = [];
    while (msgs.length && msgs[msgs.length - 1].role === "assistant") {
      dropIds.push(msgs.pop()!.id);
    }
    if (msgs.length) run(active.id, msgs, { title: active.title, dropIds });
  }, [active, streamingId, run]);

  const stop = () => abortRef.current?.abort();

  const newChat = () => {
    if (streamingId) stop();
    setActiveId(null);
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const select = (id: string) => {
    if (streamingId) stop();
    setActiveId(id);
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const booting = listState === "loading" && conversations.length === 0;
  const chatLoading = booting || (active !== null && !active.loaded);

  return (
    <div className="relative flex h-full overflow-hidden bg-[#080b11]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 transition-transform md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:hidden"
        }`}
      >
        <Sidebar
          conversations={conversations}
          activeId={activeId}
          onSelect={select}
          onNew={newChat}
          onDelete={(id) => {
            if (id === activeId && streamingId) stop();
            remove(id);
          }}
          onRename={rename}
        />
      </aside>

      <main className="relative flex min-w-0 flex-1 flex-col bg-[radial-gradient(ellipse_at_50%_0%,rgba(30,58,82,.18),transparent_52%)]">
        <header className="flex h-[58px] shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#090c13]/80 px-4 backdrop-blur-xl sm:px-6">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle sidebar"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.05] hover:text-slate-100"
          >
            <PanelLeft size={18} />
          </button>
          <div className="flex items-center gap-3">
            <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="hidden"
              onChange={(event) => uploadPdf(event.target.files?.[0])} />
            <button disabled={uploading} onClick={() => fileInput.current?.click()}
              className="flex items-center gap-1 rounded px-2 py-1 text-xs text-mute hover:bg-panel hover:text-ink">
              <FileUp size={14} /> {uploading ? "Uploading…" : `PDFs (${documents.length})`}
            </button>
            <StatusPill online={online} provider={provider} model={model} hasKey={hasProviderKey} onRetry={refreshHealth} />
          </div>
        </header>

        {documents.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.05] bg-white/[0.012] px-5 py-2.5 text-xs text-slate-400">
            <span>PDF context:</span>
            {documents.map((doc) => <span key={doc.id} className="inline-flex max-w-56 items-center gap-1 rounded-lg border border-white/[0.06] bg-white/[0.035] px-2.5 py-1.5">
              <span className="truncate">{doc.name}</span>
              <button aria-label={`Delete ${doc.name}`} onClick={() => removePdf(doc.id)} className="rounded p-0.5 text-slate-500 hover:text-rose-300"><Trash2 size={12} /></button>
            </span>)}
          </div>
        )}
        {documentError && <div className="border-b border-danger/30 bg-danger/10 px-4 py-2 text-sm text-danger">{documentError}</div>}
        {listState === "error" && (
          <div className="flex items-center justify-between gap-3 border-b border-danger/30 bg-danger/10 px-4 py-2 text-sm text-danger">
            <span>
              Couldn't reach the database. Check backend/.env (Supabase URL and key) and that
              schema.sql was run.
            </span>
            <button
              onClick={reload}
              className="shrink-0 rounded px-2 py-1 hover:bg-danger/10"
            >
              Retry
            </button>
          </div>
        )}

        <div className="min-h-0 flex-1">
          {chatLoading ? (
            <div className="grid h-full place-items-center text-sm text-dim">Loading…</div>
          ) : (
            <ChatView
              messages={active?.messages ?? []}
              streamingId={streamingId}
              onPick={send}
              onRegenerate={regenerate}
              online={online}
              provider={provider}
              model={model}
              documentCount={documents.length}
            />
          )}
        </div>

        <Composer streaming={streamingId !== null} onSend={send} onStop={stop} voiceReplies={voiceReplies} onVoiceRepliesChange={setVoiceReplies} />
      </main>
    </div>
  );
}

function AccessGate() {
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem("nexora_access_password");
    if (!saved) return;
    setChecking(true);
    void verifyAccessPassword(saved).then((valid) => {
      if (valid) setUnlocked(true);
      else sessionStorage.removeItem("nexora_access_password");
    }).finally(() => setChecking(false));
  }, []);

  const unlock = async (event: FormEvent) => {
    event.preventDefault();
    setChecking(true);
    setError("");
    const valid = await verifyAccessPassword(password);
    if (valid) {
      sessionStorage.setItem("nexora_access_password", password);
      setUnlocked(true);
    } else {
      setError("Password sahi nahi hai ya server abhi ready nahi hai.");
    }
    setChecking(false);
  };

  if (unlocked) return <Workspace />;
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080b11] px-5 text-[#e7edf7]">
      <form onSubmit={unlock} className="w-full max-w-sm rounded-2xl border border-cyan-300/15 bg-[#101722] p-7 shadow-2xl shadow-cyan-950/30">
        <div className="mb-6 flex items-center gap-3"><span className="text-2xl text-cyan-300">◇</span><div><h1 className="text-lg font-semibold">Nexora</h1><p className="text-xs text-slate-400">Personal AI workspace</p></div></div>
        <label htmlFor="nexora-password" className="mb-2 block text-sm text-slate-300">Access password</label>
        <input id="nexora-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your private password" className="mb-3 w-full rounded-xl border border-slate-700 bg-[#090e16] px-4 py-3 text-sm outline-none focus:border-cyan-300" />
        {error && <p role="alert" className="mb-3 text-sm text-rose-400">{error}</p>}
        <button disabled={checking} className="w-full rounded-xl bg-cyan-300 px-4 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60">{checking ? "Connecting…" : "Unlock Nexora"}</button>
      </form>
    </main>
  );
}

export default function App() {
  if (import.meta.env.VITE_ACCESS_REQUIRED !== "true") return <Workspace />;
  return <AccessGate />;
}
