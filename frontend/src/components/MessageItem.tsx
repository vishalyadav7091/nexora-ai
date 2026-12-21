import { Children, isValidElement, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, RotateCw, Volume2, VolumeX } from "lucide-react";
import type { Message } from "../types";
import CodeBlock from "./CodeBlock";
import Logo from "./Logo";

interface Props {
  message: Message;
  streaming: boolean;
  canRegenerate: boolean;
  onRegenerate: () => void;
}

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((n) => (typeof n === "string" || typeof n === "number" ? String(n) : ""))
    .join("");
}

export default function MessageItem({ message, streaming, canRegenerate, onRegenerate }: Props) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-raised px-4 py-2.5 text-[15px] leading-7">
          {message.content}
        </div>
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  const readAloud = () => {
    if (!("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content);
    utterance.lang = /[\u0900-\u097F]/.test(message.content) ? "hi-IN" : "en-IN";
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const waiting = streaming && message.content === "";

  return (
    <div className="flex gap-3">
      <div className="mt-1 shrink-0">
        <Logo size={22} />
      </div>
      <div className="min-w-0 flex-1">
        {message.error ? (
          <div className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {message.content}
          </div>
        ) : (
          <div className="md">
            {waiting ? (
              <span className="cursor" />
            ) : (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  pre({ children }) {
                    const child = Array.isArray(children) ? children[0] : children;
                    if (isValidElement<{ className?: string; children?: ReactNode }>(child)) {
                      const lang = /language-(\w+)/.exec(child.props.className ?? "")?.[1];
                      const code = textOf(child.props.children).replace(/\n$/, "");
                      return <CodeBlock code={code} lang={lang} />;
                    }
                    return <pre>{children}</pre>;
                  },
                  a({ href, children }) {
                    return (
                      <a href={href} target="_blank" rel="noreferrer">
                        {children}
                      </a>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}
            {streaming && !waiting && <span className="cursor" />}
          </div>
        )}

        {!streaming && !message.error && message.content && (
          <div className="mt-2 flex items-center gap-1 text-mute">
            <button
              onClick={copy}
              className="flex items-center gap-1.5 rounded px-2 py-1 text-xs hover:bg-raised hover:text-ink"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              onClick={readAloud}
              className="flex items-center gap-1.5 rounded px-2 py-1 text-xs hover:bg-raised hover:text-ink"
              aria-label={speaking ? "Stop reading aloud" : "Read aloud"}
            >
              {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
              {speaking ? "Stop voice" : "Read aloud"}
            </button>
            {canRegenerate && (
              <button
                onClick={onRegenerate}
                className="flex items-center gap-1.5 rounded px-2 py-1 text-xs hover:bg-raised hover:text-ink"
              >
                <RotateCw size={14} />
                Regenerate
              </button>
            )}
          </div>
        )}
        {message.error && canRegenerate && !streaming && (
          <button
            onClick={onRegenerate}
            className="mt-2 flex items-center gap-1.5 rounded px-2 py-1 text-xs text-mute hover:bg-raised hover:text-ink"
          >
            <RotateCw size={14} />
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
