import { useCallback, useEffect, useRef, useState } from "react";
import type { Conversation } from "../types";
import { uid } from "./utils";
import {
  deleteConversation,
  getConversation,
  listConversations,
  renameConversation,
} from "./api";

const KEY_ACTIVE = "nexora.active.v2";

export type ListState = "loading" | "ready" | "error";

/**
 * Conversation store backed by the database (Supabase, through the backend).
 * - the list loads once on start
 * - a chat's messages load when you open it
 * - new chats exist only in the browser until the first message is sent
 *   (the backend saves them during /chat)
 */
export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [listState, setListState] = useState<ListState>("loading");
  const [activeId, setActiveIdState] = useState<string | null>(() =>
    localStorage.getItem(KEY_ACTIVE)
  );
  const tried = useRef<Set<string>>(new Set());

  const patch = useCallback(
    (id: string, fn: (c: Conversation) => Conversation) => {
      setConversations((prev) => prev.map((c) => (c.id === id ? fn(c) : c)));
    },
    []
  );

  const reload = useCallback(async () => {
    tried.current.clear();
    setListState("loading");
    try {
      const list = await listConversations();
      setConversations((prev) => {
        const byId = new Map(prev.map((c) => [c.id, c]));
        const dbIds = new Set(list.map((c) => c.id));
        // Keep chats that exist only in the browser (started before the list arrived).
        const localOnly = prev.filter((c) => !dbIds.has(c.id) && c.messages.length > 0);
        return [...localOnly, ...list.map((c) => byId.get(c.id) ?? c)];
      });
      setListState("ready");
    } catch {
      setListState("error");
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (activeId) localStorage.setItem(KEY_ACTIVE, activeId);
    else localStorage.removeItem(KEY_ACTIVE);
  }, [activeId]);

  // Forget a remembered chat that no longer exists.
  useEffect(() => {
    if (listState === "ready" && activeId && !conversations.some((c) => c.id === activeId)) {
      setActiveIdState(null);
    }
  }, [listState, activeId, conversations]);

  // Load the messages of the open chat.
  useEffect(() => {
    if (!activeId) return;
    const c = conversations.find((x) => x.id === activeId);
    if (!c || c.loaded || tried.current.has(activeId)) return;
    tried.current.add(activeId);
    getConversation(activeId)
      .then((full) =>
        patch(activeId, (cur) => (cur.loaded ? cur : { ...cur, messages: full.messages, loaded: true }))
      )
      .catch(() => setListState("error"));
  }, [activeId, conversations, patch]);

  const setActiveId = useCallback((id: string | null) => setActiveIdState(id), []);

  const create = useCallback((): string => {
    const now = Date.now();
    const conv: Conversation = {
      id: uid(),
      title: "New chat",
      messages: [],
      createdAt: now,
      updatedAt: now,
      loaded: true,
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveIdState(conv.id);
    return conv.id;
  }, []);

  const remove = useCallback((id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    setActiveIdState((cur) => (cur === id ? null : cur));
    deleteConversation(id).catch(() => setListState("error"));
  }, []);

  const rename = useCallback(
    (id: string, title: string) => {
      const t = title.trim();
      if (!t) return;
      patch(id, (c) => ({ ...c, title: t }));
      renameConversation(id, t).catch(() => setListState("error"));
    },
    [patch]
  );

  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
  const active = conversations.find((c) => c.id === activeId) ?? null;

  return {
    conversations: sorted,
    active,
    activeId,
    listState,
    reload,
    setActiveId,
    create,
    patch,
    remove,
    rename,
  };
}
