import { ArrowUpRight, AudioLines, BookOpen, Cpu, FileUp, Sparkles, TerminalSquare, Workflow } from "lucide-react";
import Logo from "./Logo";

const SUGGESTIONS = [
  { title: "Understand a concept", text: "Explain how a transformer model works, in simple words", icon: Sparkles, tag: "ASK" },
  { title: "Talk to your documents", text: "Summarize the key ideas in my uploaded PDF", icon: BookOpen, tag: "RAG" },
  { title: "Run a quick calculation", text: "/calc 2 * (3 + 4)", icon: TerminalSquare, tag: "TOOL" },
  { title: "Plan your next move", text: "Help me plan a focused work week", icon: Workflow, tag: "THINK" },
];

interface Props {
  onPick: (text: string) => void;
  online: boolean | null;
  provider: string | null;
  model: string | null;
  documentCount: number;
}

export default function EmptyState({ onPick, online, provider, model, documentCount }: Props) {
  const modelName = model?.replace(/^openai\//, "").replace(/-/g, " ").toUpperCase() ?? "AI MODEL";
  const systemState = online === null ? "CONNECTING" : online ? "SYSTEM ONLINE" : "CHECK CONNECTION";
  return <div className="min-h-full overflow-y-auto px-5 py-8 sm:px-8 sm:py-10">
    <div className="mx-auto max-w-5xl">
      <section className="grid items-center gap-7 rounded-[28px] border border-cyan-200/[0.08] bg-[linear-gradient(125deg,rgba(12,20,31,.92),rgba(8,12,20,.92)_56%,rgba(15,19,34,.88))] p-5 shadow-[0_30px_100px_rgba(0,0,0,.23)] sm:gap-10 sm:p-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:p-10">
        <div className="relative mx-auto grid h-[210px] w-[210px] place-items-center sm:h-[250px] sm:w-[250px]">
          <div className="absolute inset-0 rounded-full bg-cyan-400/[0.08] blur-3xl" />
          <div className="hud-orbit hud-orbit-outer absolute inset-1 rounded-full border border-cyan-100/10" />
          <div className="hud-orbit hud-orbit-middle absolute inset-6 rounded-full border border-dashed border-cyan-200/20" />
          <div className="hud-orbit hud-orbit-inner absolute inset-[42px] rounded-full border border-sky-200/15" />
          <div className="hud-scan absolute inset-10 rounded-full" />
          <div className="relative grid h-24 w-24 place-items-center rounded-[30px] border border-cyan-200/20 bg-[#0d1822]/95 shadow-[0_0_45px_rgba(34,211,238,.16),inset_0_0_28px_rgba(34,211,238,.06)] sm:h-28 sm:w-28">
            <Logo size={58} />
          </div>
          <div className="absolute left-0 top-9 flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0a1018]/85 px-2.5 py-1.5 text-[9px] font-medium tracking-[.12em] text-cyan-100/75"><Cpu size={11} /> AI CORE</div>
          <div className="absolute bottom-7 right-0 flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0a1018]/85 px-2.5 py-1.5 text-[9px] font-medium tracking-[.12em] text-cyan-100/75"><AudioLines size={11} /> VOICE</div>
          <span className="absolute right-[25px] top-[26px] h-2 w-2 rounded-full bg-cyan-200 shadow-[0_0_12px_#67e8f9]" />
        </div>

        <div className="min-w-0 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/10 bg-cyan-200/[0.045] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.16em] text-cyan-100/75"><span className={`h-1.5 w-1.5 rounded-full ${online ? "bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" : "animate-pulse bg-amber-300"}`} /> NEXORA / {systemState}</div>
          <h1 className="mt-5 text-3xl font-semibold tracking-[-.045em] text-white sm:text-[42px] sm:leading-[1.08]">Your AI command<br className="hidden lg:block" /> center is ready.</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-400 lg:mx-0">Ask Nexora anything, speak a prompt, or bring your PDFs into the conversation. Your workspace and knowledge stay in one place.</p>
          <div className="mt-6 grid grid-cols-1 gap-2 text-left sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"><span className="block text-[9px] uppercase tracking-[.14em] text-slate-600">Inference</span><span className="mt-1 block truncate text-[11px] font-medium text-slate-300">{provider?.toUpperCase() ?? "AI PROVIDER"}</span></div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"><span className="block text-[9px] uppercase tracking-[.14em] text-slate-600">Model</span><span className="mt-1 block truncate text-[11px] font-medium text-slate-300" title={model ?? undefined}>{modelName}</span></div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"><span className="block text-[9px] uppercase tracking-[.14em] text-slate-600">Knowledge base</span><span className="mt-1 flex items-center gap-1.5 truncate text-[11px] font-medium text-slate-300"><FileUp size={12} className="text-cyan-200/70" /> {documentCount} {documentCount === 1 ? "PDF" : "PDFs"}</span></div>
          </div>
        </div>
      </section>

      <div className="mb-3 mt-8 flex items-end justify-between gap-3 px-1">
        <div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-cyan-100/50">Mission console</p><h2 className="mt-1 text-sm font-medium text-slate-200">Choose a starting point</h2></div>
        <span className="hidden items-center gap-1.5 text-[10px] text-slate-600 sm:flex"><span className="hud-wave"><i /><i /><i /><i /></span> Ready when you are</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {SUGGESTIONS.map(({ title, text, icon: Icon, tag }) => <button key={title} onClick={() => onPick(text)} className="group rounded-2xl border border-white/[0.07] bg-[#0e131d]/75 p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-cyan-200/20 hover:bg-white/[0.045] hover:shadow-[0_12px_36px_rgba(0,0,0,.16)] sm:p-5"><span className="flex items-center justify-between"><span className="grid h-9 w-9 place-items-center rounded-xl border border-cyan-200/10 bg-cyan-200/[0.06] text-cyan-100"><Icon size={16} /></span><span className="flex items-center gap-2 text-[9px] font-semibold tracking-[.16em] text-slate-600"><span>{tag}</span><ArrowUpRight size={14} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cyan-200" /></span></span><span className="mt-4 block text-xs font-semibold text-slate-200">{title}</span><span className="mt-1.5 block text-xs leading-5 text-slate-500">{text}</span></button>)}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] px-1 pt-4 text-[9px] uppercase tracking-[.15em] text-slate-600"><span>NEXORA · PERSONAL INTELLIGENCE</span><span className="flex items-center gap-1.5"><BookOpen size={11} /> Chat · Voice · PDF memory · Tools</span></div>
    </div>
  </div>;
}
