import io
import os
import re
from datetime import datetime, timezone
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from google import genai
from pydantic import BaseModel
from pypdf import PdfReader

from auth import get_current_user
from database import (
    career_profiles_collection,
    mock_interviews_collection,
    resume_reports_collection,
)

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_ID = "gemini-3.5-flash-lite"

FORMAT_INSTRUCTION = (
    "Respond strictly in plain text using only clean lines and simple numbered points (1., 2., 3.). "
    "Do not use any special formatting characters such as #, *, **, _, `, or >. "
    "Keep sentences clear, practical, and tailored to a student preparing for placements."
)

router = APIRouter(prefix="/careerpilot", tags=["CareerPilot AI"])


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


def run_agent(role_prompt: str, user_context: str) -> str:
    client = get_gemini_client()
    full_prompt = f"{role_prompt}\n\n{FORMAT_INSTRUCTION}\n\n{user_context}"
    try:
        response = client.models.generate_content(
            model=MODEL_ID,
            contents=full_prompt,
        )
        return clean_plain_text(response.text or "")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")


class ProfileRequest(BaseModel):
    degree: str
    graduation_year: int
    skills: List[str]
    projects: Optional[str] = ""
    interests: Optional[str] = ""
    target_role: Optional[str] = ""


class SkillGapRequest(BaseModel):
    target_role: str
    current_skills: Optional[List[str]] = None


class MockInterviewStartRequest(BaseModel):
    role: str
    interview_type: str = "Technical"


class MockInterviewEvalRequest(BaseModel):
    interview_id: Optional[str] = None
    role: str
    question: str
    answer: str


class SupervisorRequest(BaseModel):
    message: str


# Module 1: Student Profile Management
@router.post("/profile")
async def save_profile(
    req: ProfileRequest, current_user: dict = Depends(get_current_user)
):
    profile_doc = {
        "user_id": current_user["id"],
        "degree": req.degree,
        "graduation_year": req.graduation_year,
        "skills": req.skills,
        "projects": req.projects or "",
        "interests": req.interests or "",
        "target_role": req.target_role or "",
        "updated_at": datetime.now(timezone.utc),
    }
    await career_profiles_collection.update_one(
        {"user_id": current_user["id"]},
        {"$set": profile_doc},
        upsert=True,
    )
    return {"message": "Career profile saved", "profile": profile_doc}


@router.get("/profile")
async def get_profile(current_user: dict = Depends(get_current_user)):
    doc = await career_profiles_collection.find_one({"user_id": current_user["id"]})
    if not doc:
        return {"profile": None}
    doc["id"] = str(doc.pop("_id"))
    if "updated_at" in doc:
        doc["updated_at"] = doc["updated_at"].isoformat()
    return {"profile": doc}


# Module 2: Career Guidance Agent
@router.post("/guidance")
async def career_guidance(
    req: SupervisorRequest, current_user: dict = Depends(get_current_user)
):
    profile = await career_profiles_collection.find_one({"user_id": current_user["id"]})
    profile_text = str(profile) if profile else "No profile saved yet."
    reply = run_agent(
        "You are the Career Guidance Agent in CareerPilot AI. Recommend suitable career paths, "
        "technical and non-technical roles, and a clear step-by-step preparation roadmap.",
        f"Student Profile: {profile_text}\nQuestion: {req.message}",
    )
    return {"agent": "Career Guidance Agent", "reply": reply}


# Module 3: Resume Analysis Agent
@router.post("/analyze-resume")
async def analyze_resume(
    file: UploadFile = File(...),
    job_description: str = Form(""),
    current_user: dict = Depends(get_current_user),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF resumes are supported")

    pdf_bytes = await file.read()
    try:
        reader = PdfReader(io.BytesIO(pdf_bytes))
        resume_text = "\n".join(
            page.extract_text() or "" for page in reader.pages
        ).strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not read PDF: {str(e)}")

    if not resume_text:
        raise HTTPException(status_code=400, detail="No readable text found in resume")

    analysis = run_agent(
        "You are the Resume Analysis Agent in CareerPilot AI. Evaluate the resume for education, "
        "skills, projects, experience, ATS match score out of 100, missing skills, and concrete "
        "improvement suggestions.",
        f"Resume:\n{resume_text[:25000]}\n\nTarget Job Description:\n{job_description or 'Not provided'}",
    )

    report_doc = {
        "user_id": current_user["id"],
        "filename": file.filename,
        "analysis": analysis,
        "created_at": datetime.now(timezone.utc),
    }
    await resume_reports_collection.insert_one(report_doc)
    return {"agent": "Resume Analysis Agent", "filename": file.filename, "analysis": analysis}


# Module 4 & 5: Job Recommendation + Skill Gap Agent
@router.post("/skill-gap")
async def skill_gap_analysis(
    req: SkillGapRequest, current_user: dict = Depends(get_current_user)
):
    profile = await career_profiles_collection.find_one({"user_id": current_user["id"]})
    skills = req.current_skills or (profile.get("skills", []) if profile else [])
    reply = run_agent(
        "You are the Skill Gap and Job Recommendation Agent in CareerPilot AI. Compare the "
        "student's current skills with industry requirements for the target role. List matching "
        "skills, missing critical skills ranked by priority, suitable alternate job roles, and "
        "a 30-day learning plan.",
        f"Target Role: {req.target_role}\nCurrent Skills: {', '.join(skills) or 'None listed'}",
    )
    return {"agent": "Skill Gap Agent", "reply": reply}


# Module 6: AI Mock Interview Agent
@router.post("/mock-interview/start")
async def start_mock_interview(
    req: MockInterviewStartRequest, current_user: dict = Depends(get_current_user)
):
    questions = run_agent(
        "You are the AI Mock Interview Agent in CareerPilot AI. Generate 5 realistic interview "
        "questions for the selected role and interview type.",
        f"Role: {req.role}\nInterview Type: {req.interview_type}",
    )
    doc = {
        "user_id": current_user["id"],
        "role": req.role,
        "interview_type": req.interview_type,
        "questions": questions,
        "evaluations": [],
        "created_at": datetime.now(timezone.utc),
    }
    result = await mock_interviews_collection.insert_one(doc)
    return {
        "agent": "Mock Interview Agent",
        "interview_id": str(result.inserted_id),
        "questions": questions,
    }


@router.post("/mock-interview/evaluate")
async def evaluate_mock_answer(
    req: MockInterviewEvalRequest, current_user: dict = Depends(get_current_user)
):
    feedback = run_agent(
        "You are the AI Mock Interview Evaluator in CareerPilot AI. Score the candidate's answer "
        "out of 10, explain strengths, identify weak areas, and provide a stronger sample answer.",
        f"Role: {req.role}\nQuestion: {req.question}\nCandidate Answer: {req.answer}",
    )
    return {"agent": "Mock Interview Agent", "feedback": feedback}


# Supervisor Router: Automatically dispatches to the right specialist agent
@router.post("/ask")
async def supervisor_route(
    req: SupervisorRequest, current_user: dict = Depends(get_current_user)
):
    q = req.message.lower()
    if any(k in q for k in ("resume", "cv", "ats")):
        selected = "Resume Analysis Agent"
        instruction = "Advise the student on resume optimization, ATS keywords, and project impact."
    elif any(k in q for k in ("interview", "mock", "hr", "behavioral", "viva")):
        selected = "Mock Interview Agent"
        instruction = "Provide interview questions, strong answer structures, and preparation tips."
    elif any(k in q for k in ("skill", "gap", "learn", "roadmap", "missing")):
        selected = "Skill Gap Agent"
        instruction = "Identify likely skill gaps and build a structured learning roadmap."
    elif any(k in q for k in ("job", "role", "company", "placement", "package")):
        selected = "Job Recommendation Agent"
        instruction = "Recommend suitable fresher job roles and eligibility preparation steps."
    else:
        selected = "Career Guidance Agent"
        instruction = "Provide personalized career guidance and actionable next steps."

    profile = await career_profiles_collection.find_one({"user_id": current_user["id"]})
    profile_text = str(profile) if profile else "No profile saved yet."
    reply = run_agent(
        f"You are the {selected} in CareerPilot AI. {instruction}",
        f"Student Profile: {profile_text}\nStudent Query: {req.message}",
    )
    return {"agent": selected, "reply": reply}