# main.py

from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from jose import JWTError, jwt
from typing import Optional, List
import os
import uuid
from dotenv import load_dotenv

from parser_engine.parser import parse_document
from parser_engine.matcher import calculate_match_score
from mock_agent.agent import MockInterviewAgent
from database.supabase_client import (
    save_document,
    get_user_documents,
    get_or_create_user_progress,
    supabase
)

# -------------------------
# Load Environment Variables
# -------------------------
load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET")
ALGORITHM = "HS256"

if not JWT_SECRET:
    raise ValueError("JWT_SECRET must be set in .env file")

# -------------------------
# JWT Dependency
# -------------------------
def get_current_user(authorization: str = Header(...)):
    """Extract and verify JWT token from Authorization header"""
    try:
        # Expected format: "Bearer <token>"
        if not authorization.startswith("Bearer "):
            raise HTTPException(
                status_code=401,
                detail="Invalid authorization header format"
            )
        
        token = authorization.split(" ")[1]
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        
        # Return user info from token
        return {
            "id": payload.get("id"),
            "email": payload.get("email"),
            "is_admin": payload.get("is_admin", False)
        }
    except JWTError as e:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )
    except Exception as e:
        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )


# -------------------------
# FastAPI App
# -------------------------
app = FastAPI(title="Smart Internship Placement API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update with your frontend URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------
# Config
# -------------------------
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# -------------------------
# Request Models
# -------------------------

class MatchRequest(BaseModel):
    resume_path: str
    jd_path: str


class StartSessionRequest(BaseModel):
    role: str
    skill_gaps: List[str]


class InterviewQuestionRequest(BaseModel):
    role: str
    skill_gaps: List[str]
    session_id: Optional[str] = None


class InterviewEvaluationRequest(BaseModel):
    session_id: str
    question: str
    answer: str


class EndSessionRequest(BaseModel):
    session_id: str


# -------------------------
# Mock Interview Agent Instance
# -------------------------
mock_agent = MockInterviewAgent()


# -------------------------
# Health Check Endpoint
# -------------------------
@app.get("/")
def health_check():
    return {
        "status": "healthy",
        "message": "Smart Internship Placement API is running"
    }


# -------------------------
# Upload Endpoint (Protected)
# -------------------------
@app.post("/upload")
def upload_resume_and_jd(
    resume: UploadFile = File(...),
    jd: UploadFile = File(...),
    user=Depends(get_current_user)
):
    """
    Upload resume and job description files
    Protected endpoint - requires JWT token
    """
    try:
        user_id = user["id"]
        
        # Generate unique filenames
        resume_filename = f"{uuid.uuid4()}_{resume.filename}"
        jd_filename = f"{uuid.uuid4()}_{jd.filename}"

        resume_path = os.path.join(UPLOAD_DIR, resume_filename)
        jd_path = os.path.join(UPLOAD_DIR, jd_filename)

        # Save files
        with open(resume_path, "wb") as f:
            f.write(resume.file.read())

        with open(jd_path, "wb") as f:
            f.write(jd.file.read())

        # Parse documents
        parsed_resume = parse_document(resume_path)
        parsed_jd = parse_document(jd_path)

        # Save to database
        resume_doc = save_document(
            user_id=user_id,
            document_type="resume",
            file_name=resume.filename,
            file_path=resume_path,
            parsed_text=parsed_resume.get("raw_text", "")
        )

        jd_doc = save_document(
            user_id=user_id,
            document_type="jd",
            file_name=jd.filename,
            file_path=jd_path,
            parsed_text=parsed_jd.get("raw_text", "")
        )

        return {
            "status": "success",
            "resume": {
                "id": resume_doc["id"],
                "path": resume_path,
                "filename": resume.filename
            },
            "jd": {
                "id": jd_doc["id"],
                "path": jd_path,
                "filename": jd.filename
            }
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Match Endpoint (Protected)
# -------------------------
@app.post("/match")
def match_resume_and_jd(
    data: MatchRequest,
    user=Depends(get_current_user)
):
    """
    Calculate match score between resume and job description
    Protected endpoint - requires JWT token
    """
    try:
        if not os.path.exists(data.resume_path):
            raise HTTPException(status_code=404, detail="Resume file not found")

        if not os.path.exists(data.jd_path):
            raise HTTPException(status_code=404, detail="Job description file not found")

        # Parse documents
        parsed_resume = parse_document(data.resume_path)
        parsed_jd = parse_document(data.jd_path)

        resume_text = parsed_resume.get("raw_text", "")
        jd_text = parsed_jd.get("raw_text", "")

        if not resume_text or not jd_text:
            raise HTTPException(status_code=400, detail="Parsed text is empty")

        # Calculate match score
        score = calculate_match_score(resume_text, jd_text)

        return {
            "status": "success",
            "match_score": round(score * 100, 2),  # Convert to percentage
            "interpretation": _interpret_match_score(score)
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _interpret_match_score(score: float) -> str:
    """Provide interpretation of match score"""
    percentage = score * 100
    
    if percentage >= 80:
        return "Excellent match! Your profile aligns very well with the job requirements."
    elif percentage >= 60:
        return "Good match. Your profile meets most of the job requirements."
    elif percentage >= 40:
        return "Moderate match. Consider highlighting relevant skills more prominently."
    else:
        return "Low match. You may want to tailor your resume to better match the job description."


# -------------------------
# Get User Documents (Protected)
# -------------------------
@app.get("/documents")
def get_documents(
    document_type: Optional[str] = None,
    user=Depends(get_current_user)
):
    """
    Get user's uploaded documents
    Optional filter by document_type: 'resume' or 'jd'
    """
    try:
        user_id = user["id"]
        documents = get_user_documents(user_id, document_type)
        
        return {
            "status": "success",
            "documents": documents,
            "count": len(documents)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Start Interview Session (Protected)
# -------------------------
@app.post("/interview/start")
def start_interview_session(
    data: StartSessionRequest,
    user=Depends(get_current_user)
):
    """
    Start a new interview session
    """
    try:
        user_id = user["id"]
        
        result = mock_agent.start_session(
            user_id=user_id,
            role=data.role,
            skill_gaps=data.skill_gaps
        )
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Generate Interview Question (Protected)
# -------------------------
@app.post("/interview/question")
def generate_interview_question(
    data: InterviewQuestionRequest,
    user=Depends(get_current_user)
):
    """
    Generate interview question based on role and skill gaps
    """
    try:
        user_id = user["id"]
        
        result = mock_agent.generate_question(
            user_id=user_id,
            role=data.role,
            skill_gaps=data.skill_gaps,
            session_id=data.session_id
        )
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Evaluate Interview Answer (Protected)
# -------------------------
@app.post("/interview/evaluate")
def evaluate_interview_answer(
    data: InterviewEvaluationRequest,
    user=Depends(get_current_user)
):
    """
    Evaluate user's answer to interview question
    """
    try:
        user_id = user["id"]
        
        result = mock_agent.evaluate_answer(
            user_id=user_id,
            session_id=data.session_id,
            question=data.question,
            answer=data.answer
        )
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# End Interview Session (Protected)
# -------------------------
@app.post("/interview/end")
def end_interview_session(
    data: EndSessionRequest,
    user=Depends(get_current_user)
):
    """
    End interview session and get final score
    """
    try:
        user_id = user["id"]
        
        result = mock_agent.end_session(
            user_id=user_id,
            session_id=data.session_id
        )
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Get Session Summary (Protected)
# -------------------------
@app.get("/interview/session/{session_id}")
def get_interview_session_summary(
    session_id: str,
    user=Depends(get_current_user)
):
    """
    Get summary of a specific interview session
    """
    try:
        user_id = user["id"]
        
        result = mock_agent.get_session_summary(
            user_id=user_id,
            session_id=session_id
        )
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Get User Progress (Protected)
# -------------------------
@app.get("/progress")
def get_user_progress_endpoint(
    user=Depends(get_current_user)
):
    """
    Get user's overall interview progress
    """
    try:
        user_id = user["id"]
        progress = get_or_create_user_progress(user_id)
        
        if not progress:
            raise HTTPException(status_code=500, detail="Failed to fetch progress")
        
        return {
            "status": "success",
            "progress": progress
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Get User Sessions (Protected)
# -------------------------
@app.get("/interview/sessions")
def get_user_sessions(
    status: Optional[str] = None,
    user=Depends(get_current_user)
):
    """
    Get all interview sessions for the user
    Optional filter by status: 'active', 'completed', 'abandoned'
    """
    try:
        user_id = user["id"]
        
        query = supabase.table("interview_sessions") \
            .select("*") \
            .eq("user_id", user_id)
        
        if status:
            query = query.eq("status", status)
        
        response = query.order("created_at", desc=True).execute()
        
        sessions = response.data if response.data else []
        
        return {
            "status": "success",
            "sessions": sessions,
            "count": len(sessions)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)