from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from pydantic import BaseModel
import os
import uuid

from parser_engine.parser import parse_document
from parser_engine.matcher import calculate_match_score
from mock_agent.agent import MockInterviewAgent

app = FastAPI()

# -------------------------
# Config
# -------------------------
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# -------------------------
# Request Models
# -------------------------

class MatchRequest(BaseModel):
    resume_text: str
    job_description: str


class InterviewQuestionRequest(BaseModel):
    role: str
    skill_gaps: list[str]


class InterviewEvaluationRequest(BaseModel):
    question: str
    answer: str


# -------------------------
# Upload Endpoint
# -------------------------
@app.post("/upload")
def upload_resume_and_jd(
    resume: UploadFile = File(...),
    jd: UploadFile = File(...)
):
    try:
        resume_filename = f"{uuid.uuid4()}_{resume.filename}"
        jd_filename = f"{uuid.uuid4()}_{jd.filename}"

        resume_path = os.path.join(UPLOAD_DIR, resume_filename)
        jd_path = os.path.join(UPLOAD_DIR, jd_filename)

        with open(resume_path, "wb") as f:
            f.write(resume.file.read())

        with open(jd_path, "wb") as f:
            f.write(jd.file.read())

        return {
            "resume_path": resume_path,
            "jd_path": jd_path
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# TEXT-BASED MATCH (Optional)
# -------------------------
@app.post("/match")
def match_resume_and_jd(data: MatchRequest):
    try:
        resume_text = data.resume_text.strip()
        jd_text = data.job_description.strip()

        if not resume_text or not jd_text:
            raise HTTPException(status_code=400, detail="Input text cannot be empty")

        score = calculate_match_score(resume_text, jd_text)

        return {
            "status": "success",
            "match_score": score
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# 🔥 FILE-BASED MATCH (Used by Node Backend)
# -------------------------
@app.post("/match-file")
def match_resume_file(
    resume: UploadFile = File(...),
    job_description: str = Form(...)
):
    try:
        # Save temporary resume file
        temp_filename = f"{uuid.uuid4()}_{resume.filename}"
        temp_path = os.path.join(UPLOAD_DIR, temp_filename)

        with open(temp_path, "wb") as f:
            f.write(resume.file.read())

        # Parse resume
        parsed_resume = parse_document(temp_path)
        resume_text = parsed_resume.get("raw_text", "")

        if not resume_text:
            os.remove(temp_path)
            raise HTTPException(status_code=400, detail="Resume parsing failed")

        # Calculate match score
        score = calculate_match_score(resume_text, job_description)

        # Cleanup temp file
        os.remove(temp_path)

        return {
            "status": "success",
            "match_score": score
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Mock Interview Agent
# -------------------------
mock_agent = MockInterviewAgent()


# -------------------------
# Interview Question Endpoint
# -------------------------
@app.post("/interview/question")
def generate_interview_question(data: InterviewQuestionRequest):
    try:
        question = mock_agent.generate_question(
            role=data.role,
            skill_gaps=data.skill_gaps
        )

        return {
            "status": "success",
            "question": question
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Interview Evaluation Endpoint
# -------------------------
@app.post("/interview/evaluate")
def evaluate_interview_answer(data: InterviewEvaluationRequest):
    try:
        feedback = mock_agent.evaluate_answer(
            question=data.question,
            answer=data.answer
        )

        return {
            "status": "success",
            "feedback": feedback
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
