# database/supabase_client.py

from supabase import create_client, Client
import os
from dotenv import load_dotenv
from typing import Optional, List, Dict, Any
from datetime import datetime

load_dotenv()

# Initialize Supabase client
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
    raise ValueError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)


# =====================================================
# INTERVIEW SESSION OPERATIONS
# =====================================================

def create_interview_session(user_id: str, role: str, skill_gaps: List[str]) -> Optional[Dict]:
    """Create a new interview session"""
    try:
        data = {
            "user_id": user_id,
            "role": role,
            "skill_gaps": skill_gaps,
            "status": "active",
            "total_questions": 0
        }
        
        response = supabase.table("interview_sessions").insert(data).execute()
        return response.data[0] if response.data else None
    except Exception as e:
        print(f"Error creating interview session: {e}")
        return None


def get_active_session(user_id: str) -> Optional[Dict]:
    """Get user's active interview session"""
    try:
        response = supabase.table("interview_sessions") \
            .select("*") \
            .eq("user_id", user_id) \
            .eq("status", "active") \
            .order("created_at", desc=True) \
            .limit(1) \
            .execute()
        
        return response.data[0] if response.data else None
    except Exception as e:
        print(f"Error getting active session: {e}")
        return None


def update_session_status(session_id: str, status: str, overall_score: Optional[float] = None) -> bool:
    """Update interview session status"""
    try:
        update_data = {
            "status": status,
            "updated_at": datetime.utcnow().isoformat()
        }
        
        if status == "completed":
            update_data["completed_at"] = datetime.utcnow().isoformat()
        
        if overall_score is not None:
            update_data["overall_score"] = overall_score
        
        supabase.table("interview_sessions").update(update_data).eq("id", session_id).execute()
        return True
    except Exception as e:
        print(f"Error updating session status: {e}")
        return False


def increment_session_questions(session_id: str) -> bool:
    """Increment total questions count for a session"""
    try:
        # Get current count
        response = supabase.table("interview_sessions") \
            .select("total_questions") \
            .eq("id", session_id) \
            .single() \
            .execute()
        
        current_count = response.data.get("total_questions", 0)
        
        # Update
        supabase.table("interview_sessions") \
            .update({"total_questions": current_count + 1}) \
            .eq("id", session_id) \
            .execute()
        
        return True
    except Exception as e:
        print(f"Error incrementing questions: {e}")
        return False


# =====================================================
# CONVERSATION MEMORY OPERATIONS
# =====================================================

def save_conversation_message(
    session_id: str,
    user_id: str,
    role: str,
    content: str,
    message_type: str,
    metadata: Optional[Dict] = None
) -> bool:
    """Save a conversation message to database"""
    try:
        data = {
            "session_id": session_id,
            "user_id": user_id,
            "role": role,
            "content": content,
            "message_type": message_type,
            "metadata": metadata or {}
        }
        
        supabase.table("conversation_memory").insert(data).execute()
        return True
    except Exception as e:
        print(f"Error saving conversation message: {e}")
        return False


def get_conversation_history(session_id: str, limit: Optional[int] = None) -> List[Dict]:
    """Get conversation history for a session"""
    try:
        query = supabase.table("conversation_memory") \
            .select("*") \
            .eq("session_id", session_id) \
            .order("created_at", desc=False)
        
        if limit:
            query = query.limit(limit)
        
        response = query.execute()
        return response.data if response.data else []
    except Exception as e:
        print(f"Error getting conversation history: {e}")
        return []


def clear_conversation_history(session_id: str) -> bool:
    """Clear conversation history for a session"""
    try:
        supabase.table("conversation_memory").delete().eq("session_id", session_id).execute()
        return True
    except Exception as e:
        print(f"Error clearing conversation history: {e}")
        return False


# =====================================================
# INTERVIEW EVALUATION OPERATIONS
# =====================================================

def save_evaluation(
    session_id: str,
    user_id: str,
    question: str,
    answer: str,
    feedback: str,
    score: float,
    technical_correctness: Optional[float] = None,
    depth_of_understanding: Optional[float] = None,
    clarity: Optional[float] = None,
    strengths: Optional[List[str]] = None,
    improvements: Optional[List[str]] = None
) -> Optional[Dict]:
    """Save interview evaluation"""
    try:
        data = {
            "session_id": session_id,
            "user_id": user_id,
            "question": question,
            "answer": answer,
            "feedback": feedback,
            "score": score,
            "technical_correctness": technical_correctness,
            "depth_of_understanding": depth_of_understanding,
            "clarity": clarity,
            "strengths": strengths or [],
            "improvements": improvements or []
        }
        
        response = supabase.table("interview_evaluations").insert(data).execute()
        return response.data[0] if response.data else None
    except Exception as e:
        print(f"Error saving evaluation: {e}")
        return None


def get_session_evaluations(session_id: str) -> List[Dict]:
    """Get all evaluations for a session"""
    try:
        response = supabase.table("interview_evaluations") \
            .select("*") \
            .eq("session_id", session_id) \
            .order("created_at", desc=False) \
            .execute()
        
        return response.data if response.data else []
    except Exception as e:
        print(f"Error getting session evaluations: {e}")
        return []


def calculate_session_average_score(session_id: str) -> Optional[float]:
    """Calculate average score for a session"""
    try:
        evaluations = get_session_evaluations(session_id)
        
        if not evaluations:
            return None
        
        scores = [eval["score"] for eval in evaluations if eval.get("score")]
        
        if not scores:
            return None
        
        return sum(scores) / len(scores)
    except Exception as e:
        print(f"Error calculating average score: {e}")
        return None


# =====================================================
# USER PROGRESS OPERATIONS
# =====================================================

def get_or_create_user_progress(user_id: str) -> Optional[Dict]:
    """Get or create user progress record"""
    try:
        # Try to get existing
        response = supabase.table("user_progress") \
            .select("*") \
            .eq("user_id", user_id) \
            .single() \
            .execute()
        
        if response.data:
            return response.data
        
    except Exception:
        pass
    
    # Create new if doesn't exist
    try:
        data = {
            "user_id": user_id,
            "total_sessions": 0,
            "completed_sessions": 0,
            "total_questions_answered": 0,
            "strong_areas": [],
            "weak_areas": []
        }
        
        response = supabase.table("user_progress").insert(data).execute()
        return response.data[0] if response.data else None
    except Exception as e:
        print(f"Error creating user progress: {e}")
        return None


def update_user_progress(user_id: str) -> bool:
    """Recalculate and update user progress"""
    try:
        # Get all completed sessions
        sessions_response = supabase.table("interview_sessions") \
            .select("*") \
            .eq("user_id", user_id) \
            .execute()
        
        sessions = sessions_response.data if sessions_response.data else []
        
        total_sessions = len(sessions)
        completed_sessions = len([s for s in sessions if s["status"] == "completed"])
        
        # Get all evaluations
        evals_response = supabase.table("interview_evaluations") \
            .select("*") \
            .eq("user_id", user_id) \
            .execute()
        
        evaluations = evals_response.data if evals_response.data else []
        
        total_questions = len(evaluations)
        
        # Calculate average score
        scores = [e["score"] for e in evaluations if e.get("score")]
        avg_score = sum(scores) / len(scores) if scores else None
        
        # Update progress
        update_data = {
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions,
            "total_questions_answered": total_questions,
            "average_score": avg_score,
            "last_interview_date": datetime.utcnow().isoformat() if sessions else None,
            "updated_at": datetime.utcnow().isoformat()
        }
        
        # Upsert
        supabase.table("user_progress").upsert({
            "user_id": user_id,
            **update_data
        }).execute()
        
        return True
    except Exception as e:
        print(f"Error updating user progress: {e}")
        return False


# =====================================================
# DOCUMENT OPERATIONS
# =====================================================

def save_document(
    user_id: str,
    document_type: str,
    file_name: str,
    file_path: str,
    parsed_text: Optional[str] = None
) -> Optional[Dict]:
    """Save document metadata"""
    try:
        data = {
            "user_id": user_id,
            "document_type": document_type,
            "file_name": file_name,
            "file_path": file_path,
            "parsed_text": parsed_text
        }
        
        response = supabase.table("documents").insert(data).execute()
        return response.data[0] if response.data else None
    except Exception as e:
        print(f"Error saving document: {e}")
        return None


def update_document_match_score(doc_id: str, match_score: float, matched_with_doc_id: str) -> bool:
    """Update document with match score"""
    try:
        update_data = {
            "match_score": match_score,
            "matched_with_doc_id": matched_with_doc_id,
            "updated_at": datetime.utcnow().isoformat()
        }
        
        supabase.table("documents").update(update_data).eq("id", doc_id).execute()
        return True
    except Exception as e:
        print(f"Error updating match score: {e}")
        return False


def get_user_documents(user_id: str, document_type: Optional[str] = None) -> List[Dict]:
    """Get user's documents"""
    try:
        query = supabase.table("documents") \
            .select("*") \
            .eq("user_id", user_id)
        
        if document_type:
            query = query.eq("document_type", document_type)
        
        response = query.order("created_at", desc=True).execute()
        return response.data if response.data else []
    except Exception as e:
        print(f"Error getting user documents: {e}")
        return []