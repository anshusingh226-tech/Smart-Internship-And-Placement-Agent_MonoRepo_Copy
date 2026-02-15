# mock_agent/agent.py

from langchain_community.chat_models import ChatOllama
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
from typing import List, Dict, Optional
import re

from mock_agent.prompts import (
    INTERVIEWER_SYSTEM_PROMPT,
    QUESTION_PROMPT,
    FEEDBACK_PROMPT
)

from database.supabase_client import (
    create_interview_session,
    get_active_session,
    save_conversation_message,
    get_conversation_history,
    save_evaluation,
    increment_session_questions,
    update_session_status,
    calculate_session_average_score,
    update_user_progress
)


class MockInterviewAgent:
    def __init__(self):
        self.llm = ChatOllama(
            model="llama3",
            temperature=0.5
        )

    def _load_history_from_db(self, session_id: str) -> List:
        """Load conversation history from database and convert to LangChain messages"""
        history = get_conversation_history(session_id)
        
        messages = []
        for msg in history:
            if msg["role"] == "user":
                messages.append(HumanMessage(content=msg["content"]))
            elif msg["role"] == "assistant":
                messages.append(AIMessage(content=msg["content"]))
        
        return messages

    def _extract_score_from_feedback(self, feedback: str) -> Optional[float]:
        """Extract numerical score from feedback text"""
        try:
            # Look for patterns like "8/10", "8 out of 10", "Score: 8"
            patterns = [
                r'(\d+(?:\.\d+)?)\s*(?:/|out of)\s*10',
                r'[Ss]core:?\s*(\d+(?:\.\d+)?)',
                r'(\d+(?:\.\d+)?)\s*/\s*10'
            ]
            
            for pattern in patterns:
                match = re.search(pattern, feedback)
                if match:
                    score = float(match.group(1))
                    # Normalize to 10 if needed
                    if score <= 10:
                        return score
                    elif score <= 100:
                        return score / 10
            
            return None
        except Exception as e:
            print(f"Error extracting score: {e}")
            return None

    def start_session(self, user_id: str, role: str, skill_gaps: List[str]) -> Dict:
        """Start a new interview session"""
        try:
            # Check if there's already an active session
            existing_session = get_active_session(user_id)
            
            if existing_session:
                return {
                    "status": "success",
                    "session_id": existing_session["id"],
                    "message": "Resuming existing session",
                    "session": existing_session
                }
            
            # Create new session
            session = create_interview_session(user_id, role, skill_gaps)
            
            if not session:
                return {
                    "status": "error",
                    "message": "Failed to create interview session"
                }
            
            return {
                "status": "success",
                "session_id": session["id"],
                "message": "Interview session started",
                "session": session
            }
        
        except Exception as e:
            print(f"Error starting session: {e}")
            return {
                "status": "error",
                "message": str(e)
            }

    def generate_question(
        self,
        user_id: str,
        role: str,
        skill_gaps: List[str],
        session_id: Optional[str] = None
    ) -> Dict:
        """Generate interview question with database persistence"""
        try:
            # Get or create session
            if not session_id:
                session = get_active_session(user_id)
                if not session:
                    session_result = self.start_session(user_id, role, skill_gaps)
                    if session_result["status"] == "error":
                        return session_result
                    session = session_result["session"]
                    session_id = session["id"]
            else:
                session = get_active_session(user_id)
                if not session or session["id"] != session_id:
                    return {
                        "status": "error",
                        "message": "Invalid or inactive session"
                    }
            
            # Load conversation history from database
            history = self._load_history_from_db(session_id)
            
            # Create messages
            system_msg = SystemMessage(content=INTERVIEWER_SYSTEM_PROMPT)
            
            user_msg = HumanMessage(
                content=QUESTION_PROMPT.format(
                    role=role,
                    skill_gaps=", ".join(skill_gaps)
                )
            )
            
            messages = [system_msg] + history + [user_msg]
            
            # Get response from LLM
            response = self.llm.invoke(messages)
            question = response.content
            
            # Save to database
            save_conversation_message(
                session_id=session_id,
                user_id=user_id,
                role="assistant",
                content=question,
                message_type="question",
                metadata={"role": role, "skill_gaps": skill_gaps}
            )
            
            # Increment question count
            increment_session_questions(session_id)
            
            return {
                "status": "success",
                "session_id": session_id,
                "question": question
            }
        
        except Exception as e:
            print(f"Error generating question: {e}")
            return {
                "status": "error",
                "message": str(e)
            }

    def evaluate_answer(
        self,
        user_id: str,
        session_id: str,
        question: str,
        answer: str
    ) -> Dict:
        """Evaluate answer with database persistence"""
        try:
            # Verify session
            session = get_active_session(user_id)
            if not session or session["id"] != session_id:
                return {
                    "status": "error",
                    "message": "Invalid or inactive session"
                }
            
            # Save user's answer to conversation memory
            save_conversation_message(
                session_id=session_id,
                user_id=user_id,
                role="user",
                content=answer,
                message_type="answer",
                metadata={"question": question}
            )
            
            # Load history
            history = self._load_history_from_db(session_id)
            
            # Create evaluation prompt
            system_msg = SystemMessage(content=INTERVIEWER_SYSTEM_PROMPT)
            
            user_msg = HumanMessage(
                content=FEEDBACK_PROMPT.format(
                    question=question,
                    answer=answer
                )
            )
            
            messages = [system_msg] + history + [user_msg]
            
            # Get feedback from LLM
            response = self.llm.invoke(messages)
            feedback = response.content
            
            # Extract score
            score = self._extract_score_from_feedback(feedback)
            
            if score is None:
                # Default score if extraction fails
                score = 5.0
            
            # Save feedback to conversation memory
            save_conversation_message(
                session_id=session_id,
                user_id=user_id,
                role="assistant",
                content=feedback,
                message_type="feedback",
                metadata={"score": score}
            )
            
            # Save evaluation
            save_evaluation(
                session_id=session_id,
                user_id=user_id,
                question=question,
                answer=answer,
                feedback=feedback,
                score=score
            )
            
            return {
                "status": "success",
                "feedback": feedback,
                "score": score,
                "session_id": session_id
            }
        
        except Exception as e:
            print(f"Error evaluating answer: {e}")
            return {
                "status": "error",
                "message": str(e)
            }

    def end_session(self, user_id: str, session_id: str) -> Dict:
        """End interview session and calculate final score"""
        try:
            # Verify session
            session = get_active_session(user_id)
            if not session or session["id"] != session_id:
                return {
                    "status": "error",
                    "message": "Invalid or inactive session"
                }
            
            # Calculate average score
            avg_score = calculate_session_average_score(session_id)
            
            # Update session status
            update_session_status(session_id, "completed", avg_score)
            
            # Update user progress
            update_user_progress(user_id)
            
            return {
                "status": "success",
                "message": "Interview session completed",
                "average_score": avg_score,
                "total_questions": session["total_questions"]
            }
        
        except Exception as e:
            print(f"Error ending session: {e}")
            return {
                "status": "error",
                "message": str(e)
            }

    def get_session_summary(self, user_id: str, session_id: str) -> Dict:
        """Get summary of interview session"""
        try:
            from database.supabase_client import get_session_evaluations
            
            session = get_active_session(user_id)
            if not session and session_id:
                # Try to get completed session
                from database.supabase_client import supabase
                response = supabase.table("interview_sessions") \
                    .select("*") \
                    .eq("id", session_id) \
                    .eq("user_id", user_id) \
                    .single() \
                    .execute()
                session = response.data if response.data else None
            
            if not session:
                return {
                    "status": "error",
                    "message": "Session not found"
                }
            
            evaluations = get_session_evaluations(session_id)
            
            return {
                "status": "success",
                "session": session,
                "evaluations": evaluations,
                "total_questions": len(evaluations),
                "average_score": session.get("overall_score")
            }
        
        except Exception as e:
            print(f"Error getting session summary: {e}")
            return {
                "status": "error",
                "message": str(e)
            }