import { RotateCw } from "lucide-react";

interface Props { online: boolean | null; provider: string | null; model: string | null; hasKey: boolean | null; onRetry: () => void; }

export default function StatusPill({ online, provider, model, hasKey, onRetry }: Props) {
  if (online === null) return <span className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1.5 text-[10px] text-slate-500"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />Connecting</span>;
  if (online && provider === "groq" && hasKey === false) return <span title="Add NEXORA_API_KEY in backend/.env and restart" className="flex items-center gap-2 rounded-full border border-amber-300/15 bg-amber-300/[0.05] px-2.5 py-1.5 text-[10px] font-medium text-amber-200"><span className="h-1.5 w-1.5 rounded-full bg-amber-300" />Groq key missing</span>;
  if (online) {
    const modelName = model?.replace(/^openai\//, "").replace(/-/g, " ").toUpperCase();
    return <span title={model ?? undefined} className="flex items-center gap-2 rounded-full border border-emerald-300/10 bg-emerald-300/[0.045] px-2.5 py-1.5 text-[10px] font-medium text-emerald-200/80"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" /><span>{provider?.toUpperCase() ?? "AI"}</span>{modelName && <span className="hidden border-l border-emerald-300/15 pl-2 text-emerald-100/55 sm:inline">{modelName}</span>}</span>;
  }
  return <button onClick={onRetry} className="flex items-center gap-2 rounded-full border border-rose-300/15 bg-rose-300/[0.05] px-2.5 py-1.5 text-[10px] text-rose-200"><span className="h-1.5 w-1.5 rounded-full bg-rose-300" />Backend offline<RotateCw size={11} /></button>;
}
