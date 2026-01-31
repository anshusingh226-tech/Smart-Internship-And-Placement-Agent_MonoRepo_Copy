# langchainloop and memory building 

from langchain_community.chat_models import ChatOllama
from langchain_core.messages import HumanMessage, SystemMessage
from mock_agent.prompts import (
    INTERVIEWER_SYSTEM_PROMPT,
    QUESTION_PROMPT,
    FEEDBACK_PROMPT
)

class MockInterviewAgent:
    def __init__(self, model_name: str = "llama3"):
        self.llm = ChatOllama(
            model=model_name,
            temperature=0.7
        )

    def generate_question(self, role: str, skill_gaps: list[str]) -> str:
        system_msg = SystemMessage(content=INTERVIEWER_SYSTEM_PROMPT)

        user_msg = HumanMessage(
            content=QUESTION_PROMPT.format(
                role=role,
                skill_gaps=", ".join(skill_gaps)
            )
        )

        response = self.llm.invoke([system_msg, user_msg])
        return response.content

    def evaluate_answer(self, question: str, answer: str) -> str:
        system_msg = SystemMessage(content=INTERVIEWER_SYSTEM_PROMPT)

        user_msg = HumanMessage(
            content=FEEDBACK_PROMPT.format(
                question=question,
                answer=answer
            )
        )

        response = self.llm.invoke([system_msg, user_msg])
        return response.content