# langchainloop and memory building 

from langchain_community.chat_models import ChatOllama
from langchain_core.messages import HumanMessage, SystemMessage
from mock_agent.prompts import (
    INTERVIEWER_SYSTEM_PROMPT,
    QUESTION_PROMPT,
    FEEDBACK_PROMPT
)
from langchain.memory import ConversationBufferMemory

class MockInterviewAgent:
   
       def __init__(self):
        self.llm = ChatOllama(
            model="llama3",
            temperature=0.5
        )

        # Memory object
        self.memory = ConversationBufferMemory(return_messages=True)


    def generate_question(self, role: str, skill_gaps: list[str]) -> str:
    history = self.memory.chat_memory.messages

    system_msg = SystemMessage(content=INTERVIEWER_SYSTEM_PROMPT)

    user_msg = HumanMessage(
        content=QUESTION_PROMPT.format(
            role=role,
            skill_gaps=", ".join(skill_gaps)
        )
    )

    messages = [system_msg] + history + [user_msg]

    response = self.llm.invoke(messages)

    # Save AI response to memory
    self.memory.chat_memory.add_ai_message(response.content)

    return response.content


    def evaluate_answer(self, question: str, answer: str) -> str:
    # Save user's answer in memory
    self.memory.chat_memory.add_user_message(answer)

    system_msg = SystemMessage(content=INTERVIEWER_SYSTEM_PROMPT)

    user_msg = HumanMessage(
        content=FEEDBACK_PROMPT.format(
            question=question,
            answer=answer
        )
    )

    history = self.memory.chat_memory.messages
    messages = [system_msg] + history + [user_msg]

    response = self.llm.invoke(messages)

    # Save AI feedback to memory
    self.memory.chat_memory.add_ai_message(response.content)

    return response.content
