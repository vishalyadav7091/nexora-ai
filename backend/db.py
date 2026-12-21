"""
Personal Data Layer (Supabase).

Talks to Supabase's REST API (PostgREST) with plain httpx, so there is
no extra SDK to install. Every function here is synchronous and small.
"""
import os
from datetime import datetime, timezone

import httpx


class DBNotConfigured(RuntimeError):
    pass


_client: httpx.Client | None = None


def configured() -> bool:
    return bool(os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_SERVICE_KEY"))


def _c() -> httpx.Client:
    global _client
    if _client is None:
        if not configured():
            raise DBNotConfigured(
                "SUPABASE_URL / SUPABASE_SERVICE_KEY missing in backend/.env"
            )
        url = os.environ["SUPABASE_URL"].rstrip("/")
        key = os.environ["SUPABASE_SERVICE_KEY"]
        headers = {"apikey": key, "Content-Type": "application/json"}
        if key.startswith("eyJ"):  # legacy JWT-style service_role key
            headers["Authorization"] = f"Bearer {key}"
        _client = httpx.Client(base_url=f"{url}/rest/v1", headers=headers, timeout=15)
    return _client


def _req(method: str, path: str, **kwargs) -> httpx.Response:
    r = _c().request(method, path, **kwargs)
    r.raise_for_status()
    return r


_IGNORE_DUP = {"Prefer": "resolution=ignore-duplicates,return=minimal"}
_CONV_FIELDS = "id,title,created_at,updated_at"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------- conversations ----------

def list_conversations() -> list[dict]:
    return _req(
        "GET",
        "/conversations",
        params={"select": _CONV_FIELDS, "order": "updated_at.desc"},
    ).json()


def get_conversation(cid: str) -> dict | None:
    rows = _req(
        "GET",
        "/conversations",
        params={"id": f"eq.{cid}", "select": _CONV_FIELDS},
    ).json()
    if not rows:
        return None
    conv = rows[0]
    conv["messages"] = _req(
        "GET",
        "/messages",
        params={
            "conversation_id": f"eq.{cid}",
            "select": "id,role,content,created_at",
            "order": "created_at.asc",
        },
    ).json()
    return conv


def ensure_conversation(cid: str, title: str) -> None:
    """Create the conversation if it does not exist yet (never overwrites)."""
    _req("POST", "/conversations", json={"id": cid, "title": title}, headers=_IGNORE_DUP)


def rename_conversation(cid: str, title: str) -> None:
    _req("PATCH", "/conversations", params={"id": f"eq.{cid}"}, json={"title": title})


def touch_conversation(cid: str) -> None:
    _req("PATCH", "/conversations", params={"id": f"eq.{cid}"}, json={"updated_at": _now()})


def delete_conversation(cid: str) -> None:
    _req("DELETE", "/conversations", params={"id": f"eq.{cid}"})


# ---------- messages ----------

def insert_message(mid: str, cid: str, role: str, content: str) -> None:
    _req(
        "POST",
        "/messages",
        json={"id": mid, "conversation_id": cid, "role": role, "content": content},
        headers=_IGNORE_DUP,
    )


def delete_messages(ids: list[str]) -> None:
    if ids:
        _req("DELETE", "/messages", params={"id": f"in.({','.join(ids)})"})


# ---------- PDF documents and retrieved chunks ----------

def list_documents() -> list[dict]:
    return _req("GET", "/documents", params={"select": "id,name,created_at", "order": "created_at.desc"}).json()


def save_document(document_id: str, name: str, chunks: list[dict]) -> None:
    _req("POST", "/documents", json={"id": document_id, "name": name})
    if chunks:
        rows = [{"id": c["id"], "document_id": document_id, "page_number": c["page_number"], "content": c["content"]} for c in chunks]
        _req("POST", "/document_chunks", json=rows)


def delete_document(document_id: str) -> None:
    _req("DELETE", "/documents", params={"id": f"eq.{document_id}"})


def search_chunks(question: str) -> list[dict]:
    documents = list_documents()
    docs = {d["id"]: d["name"] for d in documents}
    if not documents:
        return []
    rows = _req(
        "GET",
        "/document_chunks",
        params={"select": "id,document_id,page_number,content", "limit": "2000"},
    ).json()
    doc_order = {doc["id"]: index for index, doc in enumerate(documents)}
    from rag import rank_chunks
    for row in rows:
        row["document_name"] = docs.get(row["document_id"], "PDF")
    rows.sort(key=lambda row: (doc_order.get(row["document_id"], len(doc_order)), row["page_number"], row["id"]))
    return rank_chunks(question, rows)
