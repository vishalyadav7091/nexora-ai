import type { Conversation, Message } from "../types";

export const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:8000";

const accessHeader = (password?: string): Record<string, string> => {
  const value = password ?? (typeof window !== "undefined" ? sessionStorage.getItem("nexora_access_password") : null);
  return value ? { "X-Nexora-Password": value } : {};
};

export interface ApiMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ChatBody {
  conversation_id: string;
  title: string;
  messages: ApiMessage[];
  user_message_id?: string;
  assistant_message_id: string;
  drop_message_ids: string[];
}

interface ApiConversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface ApiStoredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...accessHeader(), ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`Backend returned ${res.status}`);
  return res.json() as Promise<T>;
}

const toConversation = (c: ApiConversation): Conversation => ({
  id: c.id,
  title: c.title,
  messages: [],
  createdAt: Date.parse(c.created_at),
  updatedAt: Date.parse(c.updated_at),
  loaded: false,
});

export interface BackendHealth {
  online: boolean;
  provider?: string;
  model?: string;
  hasKey?: boolean;
}

export async function checkHealth(): Promise<BackendHealth> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(`${API_URL}/health`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return { online: false };
    const health = await res.json() as { provider?: string; model?: string; has_key?: boolean };
    return { online: true, provider: health.provider, model: health.model, hasKey: health.has_key };
  } catch {
    return { online: false };
  }
}

export async function verifyAccessPassword(password: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/auth/check`, { headers: accessHeader(password) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function listConversations(): Promise<Conversation[]> {
  const rows = await request<ApiConversation[]>("/conversations");
  return rows.map(toConversation);
}

export async function getConversation(id: string): Promise<{ messages: Message[] }> {
  const row = await request<ApiConversation & { messages: ApiStoredMessage[] }>(
    `/conversations/${id}`
  );
  return {
    messages: row.messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: Date.parse(m.created_at),
    })),
  };
}

export async function renameConversation(id: string, title: string): Promise<void> {
  await request(`/conversations/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
}

export async function deleteConversation(id: string): Promise<void> {
  await request(`/conversations/${id}`, { method: "DELETE" });
}

/**
 * Sends the conversation to the backend and calls onToken for every
 * chunk of text that streams back. The backend also saves the messages.
 */
export async function streamChat(
  body: ChatBody,
  onToken: (token: string) => void,
  signal: AbortSignal
): Promise<void> {
  const res = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...accessHeader() },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Backend returned ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    if (chunk) onToken(chunk);
  }
}


export interface StoredDocument { id: string; name: string; created_at: string; }

export async function listDocuments(): Promise<Array<{id: string; name: string}>> {
  const rows = await request<StoredDocument[]>("/documents");
  return rows.map((row) => ({ id: row.id, name: row.name }));
}

export async function uploadDocument(file: File): Promise<void> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_URL}/documents/upload`, { method: "POST", headers: accessHeader(), body: form });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(typeof payload.detail === "string" ? payload.detail : `Upload failed (${res.status}).`);
  }
}

export async function deleteDocument(id: string): Promise<void> {
  await request(`/documents/${id}`, { method: "DELETE" });
}

export async function transcribeVoice(blob: Blob): Promise<string> {
  const form = new FormData();
  const extension = blob.type.includes("ogg") ? "ogg" : blob.type.includes("mp4") ? "m4a" : "webm";
  form.append("file", blob, `voice.${extension}`);
  const res = await fetch(`${API_URL}/transcribe`, { method: "POST", headers: accessHeader(), body: form });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(typeof payload.detail === "string" ? payload.detail : `Voice transcription failed (${res.status}).`);
  }
  const payload = await res.json() as { text?: string };
  return payload.text?.trim() ?? "";
}
