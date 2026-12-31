import io
import os
from datetime import datetime, timezone
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from google import genai
from pydantic import BaseModel
from pypdf import PdfReader

from auth import get_current_user
from database import chats_collection

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_ID = "gemini-3.5-flash-lite"

router = APIRouter(prefix="/ai", tags=["AI Assistant"])


def get_gemini_client() -> genai.Client:
    if not GEMINI_API_KEY:
        raise HTTPException(
            status_code=500, detail="GEMINI_API_KEY is not set in backend/.env"
        )
    return genai.Client(api_key=GEMINI_API_KEY)


class ChatRequest(BaseModel):
    message: str


@router.post("/chat")
async def ai_chat(req: ChatRequest, current_user: dict = Depends(get_current_user)):
    client = get_gemini_client()
    try:
        response = client.models.generate_content(
            model=MODEL_ID,
            contents=req.message,
        )
        reply = response.text or ""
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
            "reply": c["reply"],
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
        "Answer the user's question based strictly on the following document text. "
        "If the answer is not in the document, say so clearly.\n\n"
        f"--- DOCUMENT ---\n{extracted_text[:30000]}\n\n"
        f"--- QUESTION ---\n{question}"
    )

    client = get_gemini_client()
    try:
        response = client.models.generate_content(
            model=MODEL_ID,
            contents=prompt,
        )
        answer = response.text or ""
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")

    return {"filename": file.filename, "question": question, "answer": answer}