# Smart Internship & Placement Agent

This repository contains the full-stack implementation of the **Smart Internship & Placement Agent** project.

The system helps students discover relevant internship and placement opportunities by:
- Parsing resumes and job descriptions
- Performing semantic resume–job matching
- Conducting AI-powered mock interviews for interview preparation

The project follows a **monorepo architecture** with clearly separated frontend and backend modules.

---

## Project Structure
SMART-INTERNSHIP-AND-PLACEMENT-AGENT/
│
├── backend/
│ ├── ai_backend/
│ │ ├── mock_agent/
│ │ │ ├── agent.py
│ │ │ └── prompts.py
│ │ │
│ │ ├── parser_engine/
│ │ │ ├── parser.py
│ │ │ └── matcher.py
│ │ │
│ │ ├── main.py
│ │ ├── requirements.txt
│ │ └── venv/ (ignored)
│ │
│ └── .env
│
├── frontend/
│ ├── src/
│ ├── node_modules/ (ignored)
│ ├── package.json
│ └── package-lock.json
│
├── .gitignore
├── LICENSE
└── README.md

## Frontend Implementation

The frontend is a single-page application built using **React.js**.  
It handles user interaction, data presentation, and communication with backend APIs.

### Frontend Features
- Student and administrator interfaces
- User authentication screens
- Job browsing and listings
- Resume upload interface
- Clean, responsive UI
- Component-based architecture

### Frontend Technologies
- React.js
- JavaScript
- Tailwind CSS
- Context API

---

## Backend Implementation

The backend consists of **two logical layers**:

### 1️⃣ Node.js Backend (Application Layer)
Handles:
- User authentication and authorization
- Job postings and retrieval
- API routing
- Database communication

**Technologies**
- Node.js
- Express.js
- PostgreSQL
- JWT
- bcrypt

---

### 2️⃣ Python AI Backend (Intelligence Layer)

Handles all AI-driven functionality.

#### AI Features
- Resume parsing from PDF files
- Semantic resume–job matching using embeddings
- AI-powered mock interview question generation
- AI-based interview answer evaluation

#### AI Technologies
- FastAPI
- LangChain
- Ollama (local LLM)
- Sentence Transformers
- Scikit-learn
- PyMuPDF

---

## AI Backend API Overview

### Resume & Job Matching
- `POST /upload` – Upload resume and job description
- `POST /match` – Calculate semantic match score

### Mock Interview APIs
- `POST /interview/question` – Generate interview questions
- `POST /interview/evaluate` – Evaluate interview answers

---

## Local Setup Instructions

### Prerequisites
- Python 3.10+
- Node.js (LTS)
- Git
- Ollama (for local LLM)

---

### AI Backend Setup

```bash
cd backend/ai_backend
python -m venv venv
venv\Scripts\activate   # Windows
pip install -r requirements.txt
uvicorn main:app --reload

AI Backend runs on:
http://127.0.0.1:8000


Swagger UI:
http://127.0.0.1:8000/docs

Frontend Setup
cd frontend
npm install
npm start


Frontend runs on:

http://localhost:3000

Future Enhancements

Automatic skill gap detection
Multi-round interview sessions with memory
AI-based job recommendations
Interview performance analytics
Full frontend integration with AI backend

Team Collaboration

Monorepo architecture

Clear separation of concerns

Modular and scalable backend design

AI components designed to be replaceable and extensible
