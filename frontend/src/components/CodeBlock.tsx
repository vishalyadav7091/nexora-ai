import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-line bg-[#060910]">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5 text-xs text-mute">
        <span className="font-mono">{lang || "code"}</span>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 rounded px-1.5 py-0.5 hover:bg-raised hover:text-ink"
          aria-label="Copy code"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-6">
        <code className="font-mono text-ink">{code}</code>
      </pre>
    </div>
  );
}
