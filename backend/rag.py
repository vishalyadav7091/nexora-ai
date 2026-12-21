"""PDF extraction, chunking, and lightweight lexical retrieval for Nexora."""
from __future__ import annotations

import re
import uuid
import math
import unicodedata
from io import BytesIO
from pypdf import PdfReader


def extract_pdf(data: bytes) -> list[tuple[int, str]]:
    reader = PdfReader(BytesIO(data))
    pages: list[tuple[int, str]] = []
    for page_number, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        if text:
            pages.append((page_number, text))
    return pages


def make_chunks(pages: list[tuple[int, str]], size: int = 1200, overlap: int = 180) -> list[dict]:
    result = []
    for page_number, text in pages:
        start = 0
        while start < len(text):
            end = min(start + size, len(text))
            content = text[start:end].strip()
            if content:
                result.append({"id": str(uuid.uuid4()), "page_number": page_number, "content": content})
            if end == len(text):
                break
            start = max(end - overlap, start + 1)
    return result


_STOP = {
    "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "could", "did", "do", "does",
    "for", "from", "give", "has", "have", "how", "i", "in", "into", "is", "it", "me", "my", "of", "on",
    "or", "please", "tell", "that", "the", "their", "this", "to", "was", "what", "when", "where", "which",
    "who", "why", "with", "would", "you", "your", "kya", "hai", "ka", "ke", "ki", "ko", "mein", "me",
    "mera", "meri", "mujhe", "batao", "bata", "karo", "kar", "do", "ye", "is", "par", "aur", "pdf", "document", "documents", "file", "files",
}


def _tokens(text: str) -> list[str]:
    normalized = unicodedata.normalize("NFKD", text.lower())
    normalized = "".join(char for char in normalized if not unicodedata.combining(char))
    result = []
    for word in re.findall(r"[\w]{2,}", normalized, flags=re.UNICODE):
        if word in _STOP:
            continue
        if len(word) > 5 and word.endswith("ies"):
            word = word[:-3] + "y"
        elif len(word) > 5 and word.endswith(("ing", "ers", "ies")):
            word = word[:-3]
        elif len(word) > 4 and word.endswith("ed"):
            word = word[:-2]
        elif len(word) > 4 and word.endswith("s"):
            word = word[:-1]
        result.append(word)
    return result


def rank_chunks(question: str, rows: list[dict], limit: int = 4) -> list[dict]:
    """Rank chunks with BM25 and use document-wide samples for broad prompts."""
    if not rows:
        return []

    query = set(_tokens(question))
    tokenized = [_tokens(f"{row.get('document_name', '')} {row.get('content', '')}") for row in rows]
    lengths = [len(words) for words in tokenized]
    average_length = sum(lengths) / max(len(lengths), 1)
    frequencies: dict[str, int] = {}
    for term in query:
        frequencies[term] = sum(1 for words in tokenized if term in set(words))

    ranked = []
    for row, words, length in zip(rows, tokenized, lengths):
        counts: dict[str, int] = {}
        for word in words:
            if word in query:
                counts[word] = counts.get(word, 0) + 1
        score = 0.0
        for term, count in counts.items():
            df = frequencies[term]
            idf = math.log(1 + (len(rows) - df + 0.5) / (df + 0.5))
            denominator = count + 1.5 * (1 - 0.75 + 0.75 * length / max(average_length, 1))
            score += idf * count * 2.5 / denominator
        if score > 0:
            ranked.append((score, row))
    if ranked:
        ranked.sort(key=lambda item: item[0], reverse=True)
        return [row for _, row in ranked[:limit]]

    # rows are ordered newest-document-first. Sample the latest document from
    # beginning to end, which gives broad summary requests useful coverage.
    latest_id = rows[0].get("document_id")
    latest = [row for row in rows if row.get("document_id") == latest_id]
    if not latest:
        latest = rows
    if len(latest) <= limit:
        return latest
    if limit == 1:
        return [latest[0]]
    indexes = [round(i * (len(latest) - 1) / (limit - 1)) for i in range(limit)]
    return [latest[index] for index in indexes]
