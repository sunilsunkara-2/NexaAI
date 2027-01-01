import io
import json
import os
import re
from datetime import datetime, timezone
from typing import List, Optional

from bson import ObjectId
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from google import genai
from pydantic import BaseModel
from pypdf import PdfReader

from auth import get_current_user
from database import (
    career_profiles_collection,
    mock_interviews_collection,
    prep_logs_collection,
    resume_reports_collection,
    roadmaps_collection,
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


def run_raw_json_agent(prompt: str) -> str:
    client = get_gemini_client()
    try:
        response = client.models.generate_content(
            model=MODEL_ID,
            contents=prompt,
        )
        return (response.text or "").strip()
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


class AdaptiveNextRequest(BaseModel):
    interview_id: Optional[str] = None
    role: str
    interview_type: str = "Technical"
    history: List[dict] = []  # [{"question": "...", "answer": "..."}]


class FinalEvaluateRequest(BaseModel):
    interview_id: Optional[str] = None
    role: str
    interview_type: str = "Technical"
    history: List[dict] = []


class CommCoachRequest(BaseModel):
    mode: str = "Simple English"  # "Simple English" | "Grammar Focus" | "Strict Grammar"
    question: Optional[str] = None
    user_answer: Optional[str] = None
    action: str = "evaluate"  # "start" | "evaluate"


class PrepQuestionRequest(BaseModel):
    category: str  # "DSA" | "Aptitude" | "LeetCode" | "HackerRank" | "Hackathon"
    topic: str
    difficulty: str = "Medium"


class PrepEvaluateRequest(BaseModel):
    category: str
    topic: str
    question: str
    user_answer: str


class RoadmapGenerateRequest(BaseModel):
    target_role: str
    weeks: int = 8
    hours_per_day: int = 2


class MilestoneToggleRequest(BaseModel):
    roadmap_id: str
    week_index: int
    completed: bool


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


# Module 3: Resume Analysis Agent (with persistent storage & delete)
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
        "job_description": job_description or "",
        "resume_text": resume_text,
        "analysis": analysis,
        "created_at": datetime.now(timezone.utc),
    }
    result = await resume_reports_collection.insert_one(report_doc)
    return {
        "id": str(result.inserted_id),
        "agent": "Resume Analysis Agent",
        "filename": file.filename,
        "analysis": analysis,
        "created_at": report_doc["created_at"].isoformat(),
    }


@router.get("/resumes")
async def list_resumes(current_user: dict = Depends(get_current_user)):
    cursor = resume_reports_collection.find({"user_id": current_user["id"]}).sort(
        "created_at", -1
    )
    docs = await cursor.to_list(length=100)
    resumes = []
    for doc in docs:
        resumes.append(
            {
                "id": str(doc["_id"]),
                "filename": doc.get("filename", "resume.pdf"),
                "job_description": doc.get("job_description", ""),
                "analysis": doc.get("analysis", ""),
                "created_at": doc["created_at"].isoformat()
                if doc.get("created_at")
                else "",
            }
        )
    return resumes


@router.delete("/resumes/{resume_id}")
async def delete_resume(
    resume_id: str, current_user: dict = Depends(get_current_user)
):
    if not ObjectId.is_valid(resume_id):
        raise HTTPException(status_code=400, detail="Invalid resume ID")

    result = await resume_reports_collection.delete_one(
        {"_id": ObjectId(resume_id), "user_id": current_user["id"]}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Resume not found")

    return {"message": "Resume deleted successfully", "id": resume_id}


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


# Module 6: AI Mock Interview Agent (Standard + 45-Min Adaptive)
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


@router.post("/mock-interview/next")
async def next_adaptive_question(
    req: AdaptiveNextRequest, current_user: dict = Depends(get_current_user)
):
    transcript = "\n\n".join(
        f"Q{i + 1}: {item.get('question', '')}\nA{i + 1}: {item.get('answer', '')}"
        for i, item in enumerate(req.history)
    ) or "No questions asked yet."

    if not req.history:
        prompt = (
            f"You are conducting a 45-minute {req.interview_type} interview for a {req.role} role. "
            "Ask ONE clear opening question. Do not include commentary or answers."
        )
    else:
        prompt = (
            f"You are conducting a 45-minute {req.interview_type} interview for a {req.role} role. "
            "Based on the candidate's previous answers, ask ONE relevant follow-up or next-level question "
            "to test their depth, clarity, or weak areas. Do not repeat earlier questions. "
            "Output ONLY the question text."
        )

    question = run_agent(prompt, f"Interview Transcript so far:\n{transcript}")
    return {"agent": "Mock Interview Agent", "question": question}


@router.post("/mock-interview/final-evaluate")
async def final_interview_evaluate(
    req: FinalEvaluateRequest, current_user: dict = Depends(get_current_user)
):
    transcript = "\n\n".join(
        f"Q{i + 1}: {item.get('question', '')}\nA{i + 1}: {item.get('answer', '')}"
        for i, item in enumerate(req.history)
    )
    if not transcript:
        raise HTTPException(status_code=400, detail="No interview answers to evaluate.")

    report = run_agent(
        f"You are the Lead Interview Evaluator for a 45-minute {req.interview_type} interview "
        f"for the {req.role} role. Evaluate the entire transcript honestly and return:\n"
        "1. Overall Marks out of 100.\n"
        "2. Marks breakdown: Content Knowledge, Communication Clarity, Confidence and Structure.\n"
        "3. Key strengths shown in the answers.\n"
        "4. Mistakes and weak areas found.\n"
        "5. Specific improvements and sample better answers for the weakest questions.",
        f"Full Interview Transcript:\n{transcript}",
    )

    doc = {
        "user_id": current_user["id"],
        "role": req.role,
        "interview_type": req.interview_type,
        "duration_mode": "45-minute adaptive",
        "transcript": req.history,
        "final_report": report,
        "created_at": datetime.now(timezone.utc),
    }
    await mock_interviews_collection.insert_one(doc)
    return {"agent": "Lead Interview Evaluator", "report": report}


# Module 7: Daily English Communication Coach
@router.post("/communication-coach")
async def communication_coach(
    req: CommCoachRequest, current_user: dict = Depends(get_current_user)
):
    mode = req.mode
    if mode == "Simple English":
        style_rule = (
            "Mode: Simple English. Keep feedback warm, short, and easy to speak. "
            "Rewrite any awkward sentence in simple everyday English without heavy grammar jargon."
        )
    elif mode == "Grammar Focus":
        style_rule = (
            "Mode: Grammar Focus. Point out grammar errors clearly, explain why they are wrong "
            "in simple terms, and provide the corrected sentence."
        )
    else:
        style_rule = (
            "Mode: Strict Grammar Rule. Strictly enforce all English grammar rules including "
            "tenses, articles (a, an, the), prepositions, subject-verb agreement, and sentence "
            "structure. List every single mistake, state the exact grammar rule broken, give the "
            "strictly corrected sentence, and score the answer out of 10."
        )

    if req.action == "start" or not req.user_answer:
        question = run_agent(
            f"You are a daily English communication coach. {style_rule} "
            "Ask ONE realistic daily-life, college, or workplace question for the user to practice speaking.",
            "Generate today's speaking practice question only.",
        )
        return {
            "agent": "Communication Coach",
            "mode": mode,
            "question": question,
            "feedback": "",
        }

    feedback = run_agent(
        f"You are a daily English communication coach. {style_rule} "
        "Review the user's spoken/written answer to the question. Show:\n"
        "1. Original answer summary and whether it is correct or has errors.\n"
        "2. Corrections based strictly on the selected mode.\n"
        "3. A natural improved version the user can repeat aloud.\n"
        "4. One follow-up question to keep the daily conversation going.",
        f"Question asked: {req.question or 'Daily practice'}\nUser Answer: {req.user_answer}",
    )
    return {"agent": "Communication Coach", "mode": mode, "feedback": feedback}


# Module 8: DSA, LeetCode, HackerRank, Hackathon & Aptitude Prep
@router.post("/prep/generate")
async def generate_prep_question(
    req: PrepQuestionRequest, current_user: dict = Depends(get_current_user)
):
    if req.category == "LeetCode":
        style = (
            "Format like a real LeetCode problem: Problem Title, Problem Statement, "
            "2 Examples with Input/Output/Explanation, and Constraints."
        )
    elif req.category == "HackerRank":
        style = (
            "Format like a real HackerRank coding challenge: Problem Statement, "
            "Input Format, Output Format, Constraints, Sample Input, Sample Output, and Explanation."
        )
    elif req.category == "Hackathon":
        style = (
            "Generate a realistic Hackathon problem statement: Challenge Title, Real-World Problem, "
            "Key Features Required, Suggested Tech Stack, and Judging Criteria (Innovation, Feasibility, Impact)."
        )
    else:
        style = "Show: Topic, Question, and Constraints or Hints."

    question = run_agent(
        f"You are an expert placement and coding competition coach for B.Tech students. "
        f"Generate 1 fresh {req.difficulty} {req.category} practice prompt on the topic: {req.topic}. "
        f"{style}",
        f"Category: {req.category}\nTopic: {req.topic}\nDifficulty: {req.difficulty}",
    )
    return {"agent": "Coding & Prep Coach", "question": question}


@router.post("/prep/evaluate")
async def evaluate_prep_answer(
    req: PrepEvaluateRequest, current_user: dict = Depends(get_current_user)
):
    if req.category == "Hackathon":
        eval_guide = (
            "1. Score out of 10.\n"
            "2. Strengths of the proposed solution/architecture.\n"
            "3. Missing edge cases, scalability, or MVP gaps.\n"
            "4. How to pitch this in 2 minutes to judges.\n"
            "5. Suggested improvements to win."
        )
    else:
        eval_guide = (
            "1. Score out of 10.\n"
            "2. Correctness (Correct, Partially Correct, or Incorrect).\n"
            "3. Clear step-by-step explanation.\n"
            "4. Time and Space Complexity (for DSA/LeetCode/HackerRank) or Shortcut Trick (for Aptitude).\n"
            "5. Better or optimal approach."
        )

    feedback = run_agent(
        f"You are an expert {req.category} evaluator. Evaluate the student's answer and show:\n{eval_guide}",
        f"Topic: {req.topic}\nQuestion: {req.question}\nStudent Answer: {req.user_answer}",
    )
    await prep_logs_collection.insert_one(
        {
            "user_id": current_user["id"],
            "category": req.category,
            "topic": req.topic,
            "question": req.question,
            "user_answer": req.user_answer,
            "feedback": feedback,
            "created_at": datetime.now(timezone.utc),
        }
    )
    return {"agent": "Coding & Prep Coach", "feedback": feedback}


@router.get("/prep/stats")
async def get_prep_stats(current_user: dict = Depends(get_current_user)):
    uid = current_user["id"]
    total = await prep_logs_collection.count_documents({"user_id": uid})
    dsa_count = await prep_logs_collection.count_documents(
        {"user_id": uid, "category": {"$in": ["DSA", "LeetCode", "HackerRank"]}}
    )
    apt_count = await prep_logs_collection.count_documents(
        {"user_id": uid, "category": "Aptitude"}
    )
    resumes_count = await resume_reports_collection.count_documents({"user_id": uid})
    return {
        "total_practiced": total,
        "dsa_solved": dsa_count,
        "aptitude_solved": apt_count,
        "resumes_saved": resumes_count,
    }


# Module 9: Progress Tracking & Learning Roadmap
@router.post("/roadmap/generate")
async def generate_roadmap(
    req: RoadmapGenerateRequest, current_user: dict = Depends(get_current_user)
):
    uid = current_user["id"]
    prompt = f"""
Create a practical {req.weeks}-week placement learning roadmap for a B.Tech student targeting "{req.target_role}" studying {req.hours_per_day} hours per day.
Return ONLY a valid JSON array with no markdown backticks and no extra commentary:
[
  {{
    "week": 1,
    "title": "Short Week Title",
    "focus": "Main skills and topics to cover this week",
    "tasks": ["Task 1", "Task 2", "Task 3"],
    "completed": false
  }}
]
"""
    raw = run_raw_json_agent(prompt)
    cleaned = re.sub(r"```json|```", "", raw).strip()
    try:
        milestones = json.loads(cleaned)
        if not isinstance(milestones, list):
            raise ValueError("Expected JSON list")
    except Exception:
        milestones = [
            {
                "week": i + 1,
                "title": f"Week {i + 1}: Core {req.target_role} Prep",
                "focus": f"Build fundamentals and practice key skills for {req.target_role}.",
                "tasks": [
                    "Study core concepts",
                    "Practice 5 DSA/Aptitude questions",
                    "Work on portfolio project",
                ],
                "completed": False,
            }
            for i in range(req.weeks)
        ]

    doc = {
        "user_id": uid,
        "target_role": req.target_role,
        "weeks": req.weeks,
        "hours_per_day": req.hours_per_day,
        "milestones": milestones,
        "created_at": datetime.now(timezone.utc),
    }
    res = await roadmaps_collection.insert_one(doc)
    return {
        "id": str(res.inserted_id),
        "target_role": doc["target_role"],
        "weeks": doc["weeks"],
        "hours_per_day": doc["hours_per_day"],
        "milestones": doc["milestones"],
        "created_at": doc["created_at"].isoformat(),
    }


@router.get("/roadmap")
async def get_latest_roadmap(current_user: dict = Depends(get_current_user)):
    uid = current_user["id"]
    doc = await roadmaps_collection.find_one(
        {"user_id": uid},
        sort=[("created_at", -1)],
    )
    if not doc:
        return {"roadmap": None}
    doc["id"] = str(doc.pop("_id"))
    if "created_at" in doc and doc["created_at"]:
        doc["created_at"] = doc["created_at"].isoformat()
    return {"roadmap": doc}


@router.patch("/roadmap/toggle")
async def toggle_roadmap_milestone(
    req: MilestoneToggleRequest, current_user: dict = Depends(get_current_user)
):
    if not ObjectId.is_valid(req.roadmap_id):
        raise HTTPException(status_code=400, detail="Invalid roadmap ID")
    field = f"milestones.{req.week_index}.completed"
    await roadmaps_collection.update_one(
        {"_id": ObjectId(req.roadmap_id), "user_id": current_user["id"]},
        {"$set": {field: req.completed}},
    )
    return {"ok": True, "week_index": req.week_index, "completed": req.completed}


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