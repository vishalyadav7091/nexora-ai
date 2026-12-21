import { useEffect, useRef } from "react";
import type { Message } from "../types";
import MessageItem from "./MessageItem";
import EmptyState from "./EmptyState";

interface Props {
  messages: Message[];
  streamingId: string | null;
  onPick: (text: string) => void;
  onRegenerate: () => void;
  online: boolean | null;
  provider: string | null;
  model: string | null;
  documentCount: number;
}

export default function ChatView({ messages, streamingId, onPick, onRegenerate, online, provider, model, documentCount }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  useEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Always jump to bottom when a new message is added by the user.
  const lastRole = messages[messages.length - 1]?.role;
  useEffect(() => {
    stick.current = true;
  }, [messages.length, lastRole]);

  if (messages.length === 0) return <EmptyState onPick={onPick} online={online} provider={provider} model={model} documentCount={documentCount} />;

  const lastAssistantId = [...messages].reverse().find((m) => m.role === "assistant")?.id;

  return (
    <div ref={scroller} onScroll={onScroll} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-7 px-4 py-8">
        {messages.map((m) => (
          <MessageItem
            key={m.id}
            message={m}
            streaming={m.id === streamingId}
            canRegenerate={m.id === lastAssistantId && !streamingId}
            onRegenerate={onRegenerate}
          />
        ))}
      </div>
    </div>
  );
}
