import io
import math
import os
import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List

from dotenv import load_dotenv
from google import genai
from pypdf import PdfReader

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
EMBEDDING_MODEL = "gemini-embedding-001"
GENERATION_MODEL = "gemini-3.5-flash-lite"


def get_gemini_client() -> genai.Client:
    return genai.Client(api_key=GEMINI_API_KEY)


def clean_plain_text(text: str) -> str:
    text = text.replace("**", "")
    text = re.sub(r"#{1,6}\s?", "", text)
    text = re.sub(r"[`*_>]", "", text)
    return text.strip()


def extract_pages_from_pdf(file_bytes: bytes) -> List[Dict[str, Any]]:
    reader = PdfReader(io.BytesIO(file_bytes))
    pages = []
    for index, page in enumerate(reader.pages):
        text = page.extract_text() or ""
        if text.strip():
            pages.append({"page": index + 1, "text": text.strip()})
    return pages


def chunk_text(text: str, chunk_size: int = 800, overlap: int = 150) -> List[str]:
    chunks = []
    start = 0
    length = len(text)
    while start < length:
        end = start + chunk_size
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        start += chunk_size - overlap
    return chunks


def get_embedding(client: genai.Client, text: str) -> List[float]:
    response = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=text,
    )
    return response.embeddings[0].values


def cosine_similarity(a: List[float], b: List[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


async def ingest_pdf_to_mongo(
    chunks_collection,
    pdfs_collection,
    user_id: str,
    filename: str,
    file_bytes: bytes,
) -> Dict[str, Any]:
    pages = extract_pages_from_pdf(file_bytes)
    if not pages:
        raise ValueError("No readable text found in this PDF.")

    client = get_gemini_client()
    pdf_id = str(uuid.uuid4())
    chunk_docs = []

    for page_obj in pages:
        page_num = page_obj["page"]
        for chunk_idx, chunk in enumerate(chunk_text(page_obj["text"])):
            embedding = get_embedding(client, chunk)
            chunk_docs.append(
                {
                    "pdf_id": pdf_id,
                    "user_id": user_id,
                    "filename": filename,
                    "page": page_num,
                    "chunk_index": chunk_idx,
                    "text": chunk,
                    "embedding": embedding,
                    "created_at": datetime.now(timezone.utc),
                }
            )

    if chunk_docs:
        await chunks_collection.insert_many(chunk_docs)

    pdf_meta = {
        "pdf_id": pdf_id,
        "user_id": user_id,
        "filename": filename,
        "page_count": len(pages),
        "chunk_count": len(chunk_docs),
        "created_at": datetime.now(timezone.utc),
    }
    await pdfs_collection.insert_one(pdf_meta)

    return {
        "pdf_id": pdf_id,
        "filename": filename,
        "pages": len(pages),
        "chunks": len(chunk_docs),
    }


async def query_rag(
    chunks_collection,
    user_id: str,
    question: str,
    pdf_id: str | None = None,
    top_k: int = 12,
) -> Dict[str, Any]:
    client = get_gemini_client()

    query_filter: Dict[str, Any] = {"user_id": user_id}
    if pdf_id:
        query_filter["pdf_id"] = pdf_id

    cursor = chunks_collection.find(query_filter)
    docs = await cursor.to_list(length=5000)

    if not docs:
        return {
            "answer": "I could not find relevant information in your uploaded documents.",
            "sources": [],
        }

    q_lower = question.lower()
    full_doc_keywords = (
        "how many",
        "total",
        "count",
        "list all",
        "all experiments",
        "summary",
        "summarize",
        "overview",
        "entire pdf",
        "whole pdf",
        "this pdf",
        "table of contents",
        "topics",
    )
    use_full_doc = pdf_id is not None and any(k in q_lower for k in full_doc_keywords)

    if use_full_doc:
        # Sort every chunk in reading order so Gemini can see the entire document
        docs.sort(key=lambda d: (d.get("page", 0), d.get("chunk_index", 0)))
        context_blocks = [
            f"File: {r['filename']} Page {r['page']}\n{r['text']}"
            for r in docs
        ]
        seen_pages = set()
        sources = []
        for r in docs:
            key = (r["pdf_id"], r["page"])
            if key not in seen_pages:
                seen_pages.add(key)
                sources.append(
                    {
                        "filename": r["filename"],
                        "page": r["page"],
                        "pdf_id": r["pdf_id"],
                        "score": 1.0,
                    }
                )
    else:
        query_vector = get_embedding(client, question)
        scored = []
        for doc in docs:
            embedding = doc.get("embedding")
            if embedding:
                score = cosine_similarity(query_vector, embedding)
                scored.append((score, doc))

        scored.sort(key=lambda item: item[0], reverse=True)
        top_results = scored[:top_k]

        context_blocks = []
        sources = []
        for score, r in top_results:
            context_blocks.append(f"File: {r['filename']} Page {r['page']}\n{r['text']}")
            sources.append(
                {
                    "filename": r["filename"],
                    "page": r["page"],
                    "pdf_id": r["pdf_id"],
                    "score": round(score, 3),
                }
            )

    context = "\n\n".join(context_blocks)
    prompt = f"""You are NexaAI, a helpful study and research assistant.
Carefully analyze all of the provided document context to answer the user's question thoroughly.
If the user asks how many items or experiments exist, scan the entire context, list each one you find with its page number, and state the total count clearly.
Respond strictly in plain text using only clean lines and simple numbered points (1., 2., 3.).
Do not use any special formatting characters such as #, *, **, _, `, or >.
Mention the filename and page number in plain text at the end of a point when relevant.
If the answer truly is not in the context, clearly say so.

Context:
{context}

Question: {question}
"""

    response = client.models.generate_content(
        model=GENERATION_MODEL,
        contents=prompt,
    )

    return {
        "answer": clean_plain_text(response.text or ""),
        "sources": sources,
    }