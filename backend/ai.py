import io
import os
import re
from datetime import datetime, timezone
from typing import Optional

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from google import genai
from pydantic import BaseModel
from pypdf import PdfReader

from auth import get_current_user
from database import chats_collection, chunks_collection, pdfs_collection
from rag import ingest_pdf_to_mongo, query_rag

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_ID = "gemini-3.5-flash-lite"

FORMAT_INSTRUCTION = (
    "Respond strictly in plain text using only clean lines and simple numbered points (1., 2., 3.). "
    "Do not use any special formatting characters such as #, *, **, _, `, or >. "
    "Keep sentences clear, concise, and well-spaced."
)

router = APIRouter(prefix="/ai", tags=["AI Assistant"])


def get_gemini_client() -> genai.Client:
    if not GEMINI_API_KEY:
        raise HTTPException(
            status_code=500, detail="GEMINI_API_KEY is not set in backend/.env"
        )
    return genai.Client(api_key=GEMINI_API_KEY)


def clean_plain_text(text: str) -> str:
    text = text.replace("**", "")
    text = re.sub(r"#{1,6}\s?", "", text)
    text = re.sub(r"[`*_>]", "", text)
    return text.strip()


class ChatRequest(BaseModel):
    message: str


class RagQueryRequest(BaseModel):
    question: str
    pdf_id: Optional[str] = None


@router.post("/chat")
async def ai_chat(req: ChatRequest, current_user: dict = Depends(get_current_user)):
    client = get_gemini_client()
    prompt = f"{FORMAT_INSTRUCTION}\n\nUser question: {req.message}"
    try:
        response = client.models.generate_content(
            model=MODEL_ID,
            contents=prompt,
        )
        reply = clean_plain_text(response.text or "")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")

    chat_doc = {
        "user_id": current_user["id"],
        "message": req.message,
        "reply": reply,
        "created_at": datetime.now(timezone.utc),
    }
    await chats_collection.insert_one(chat_doc)
    return {"reply": reply}


@router.get("/history")
async def get_chat_history(current_user: dict = Depends(get_current_user)):
    cursor = chats_collection.find({"user_id": current_user["id"]}).sort(
        "created_at", -1
    )
    chats = await cursor.to_list(length=50)
    return [
        {
            "id": str(c["_id"]),
            "message": c["message"],
            "reply": clean_plain_text(c["reply"]),
            "created_at": c["created_at"].isoformat(),
        }
        for c in chats
    ]


@router.post("/pdf-qa")
async def pdf_qa(
    file: UploadFile = File(...),
    question: str = Form(...),
    current_user: dict = Depends(get_current_user),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    pdf_bytes = await file.read()
    try:
        reader = PdfReader(io.BytesIO(pdf_bytes))
        extracted_text = "\n".join(
            page.extract_text() or "" for page in reader.pages
        ).strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not read PDF: {str(e)}")

    if not extracted_text:
        raise HTTPException(
            status_code=400, detail="No readable text found in this PDF"
        )

    prompt = (
        f"{FORMAT_INSTRUCTION}\n\n"
        "Answer the user's question based strictly on the following document text. "
        "If the answer is not in the document, say so clearly.\n\n"
        f"Document:\n{extracted_text[:30000]}\n\n"
        f"Question:\n{question}"
    )

    client = get_gemini_client()
    try:
        response = client.models.generate_content(
            model=MODEL_ID,
            contents=prompt,
        )
        answer = clean_plain_text(response.text or "")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")

    return {"filename": file.filename, "question": question, "answer": answer}


@router.post("/upload-pdf")
async def upload_pdf(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    pdf_bytes = await file.read()
    try:
        result = await ingest_pdf_to_mongo(
            chunks_collection=chunks_collection,
            pdfs_collection=pdfs_collection,
            user_id=current_user["id"],
            filename=file.filename,
            file_bytes=pdf_bytes,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion error: {str(e)}")


@router.get("/pdfs")
async def list_pdfs(current_user: dict = Depends(get_current_user)):
    cursor = pdfs_collection.find({"user_id": current_user["id"]}).sort(
        "created_at", -1
    )
    docs = await cursor.to_list(length=50)
    return [
        {
            "pdf_id": d["pdf_id"],
            "filename": d["filename"],
            "page_count": d["page_count"],
            "chunk_count": d["chunk_count"],
            "created_at": d["created_at"].isoformat(),
        }
        for d in docs
    ]


@router.post("/rag-qa")
async def rag_qa(
    req: RagQueryRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        result = await query_rag(
            chunks_collection=chunks_collection,
            user_id=current_user["id"],
            question=req.question,
            pdf_id=req.pdf_id,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RAG query error: {str(e)}")


@router.delete("/pdfs/{pdf_id}")
async def delete_pdf(
    pdf_id: str,
    current_user: dict = Depends(get_current_user),
):
    deleted_meta = await pdfs_collection.delete_one(
        {"pdf_id": pdf_id, "user_id": current_user["id"]}
    )
    if deleted_meta.deleted_count == 0:
        raise HTTPException(status_code=404, detail="PDF not found")

    await chunks_collection.delete_many(
        {"pdf_id": pdf_id, "user_id": current_user["id"]}
    )
    return {"message": "PDF deleted", "pdf_id": pdf_id}