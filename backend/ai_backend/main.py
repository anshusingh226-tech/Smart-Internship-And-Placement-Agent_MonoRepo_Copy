from fastapi import FastAPI, UploadFile, File, HTTPException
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
    resume_path: str
    jd_path: str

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
        # Generate unique filenames
        resume_filename = f"{uuid.uuid4()}_{resume.filename}"
        jd_filename = f"{uuid.uuid4()}_{jd.filename}"

        resume_path = os.path.join(UPLOAD_DIR, resume_filename)
        jd_path = os.path.join(UPLOAD_DIR, jd_filename)

        # Save resume file
        with open(resume_path, "wb") as f:
            f.write(resume.file.read())

        # Save JD file
        with open(jd_path, "wb") as f:
            f.write(jd.file.read())

        return {
            "resume_path": resume_path,
            "jd_path": jd_path
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -------------------------
# Match Endpoint
# -------------------------
@app.post("/match")
def match_resume_and_jd(data: MatchRequest):
    try:
        # Check file existence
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
            "match_score": score
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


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
