# Smart Internship & Placement Agent

This repository contains the full-stack implementation of the **Smart Internship & Placement Agent** project.  
The system is designed to assist students in discovering relevant internship and placement opportunities while enabling administrators to manage job postings efficiently.

The project follows a monorepo structure with separate frontend and backend modules.

---

## Project Structure
smart-internship-placement-agent/
├── backend/
│ ├── src/
│ │ ├── config/
│ │ ├── controllers/
│ │ ├── middleware/
│ │ ├── routes/
│ │ ├── app.js
│ │ └── server.js
│ ├── package.json
│ ├── package-lock.json
│ └── .env
├── frontend/
│ ├── public/
│ ├── src/
│ │ ├── components/
│ │ ├── contexts/
│ │ ├── layouts/
│ │ ├── pages/
│ │ ├── routes/
│ │ ├── App.js
│ │ ├── index.js
│ │ └── index.css
│ ├── package.json
│ └── package-lock.json
└── README.md

---


---

## Frontend Implementation

The frontend is a single-page application built using React.js. It is responsible for user interaction, data presentation, and communication with the backend APIs.

### Frontend Features
- Student and administrator interfaces
- User authentication screens (login and registration)
- Student dashboard
- Job listing and browsing
- Modular component-based design
- Context-based global state management
- Responsive UI using Tailwind CSS

### Frontend Technologies
- React.js
- JavaScript
- Tailwind CSS
- Context API
- PostCSS

---

## Backend Implementation

The backend is a RESTful API server developed using Node.js and Express.js. It handles business logic, authentication, authorization, and database communication.

### Backend Features
- User registration and login
- JWT-based authentication
- Password hashing using bcrypt
- Role-based access control (student and admin)
- Job creation and retrieval
- Student profile management
- Protected routes using authentication middleware
- PostgreSQL database integration

### Backend Technologies
- Node.js
- Express.js
- PostgreSQL
- JWT (JSON Web Tokens)
- bcrypt
- dotenv

---

## Database Design

The application uses PostgreSQL as the relational database.

### Core Tables
- Users: stores student and admin credentials and roles
- Jobs: stores internship and placement opportunities
- Student Profiles: stores education, skills, and resume data

Relationships are maintained using foreign keys to ensure data consistency and integrity.

---

## Authentication and Authorization Flow

1. A user registers or logs in through the frontend.
2. The backend validates credentials.
3. A JWT token is generated and returned.
4. The frontend stores the token and includes it in API requests.
5. Backend middleware verifies the token before allowing access to protected routes.

---

## API Overview

### Authentication APIs
- POST `/api/auth/register` – Register a new user
- POST `/api/auth/login` – Authenticate user and issue JWT

### Job APIs
- POST `/api/jobs` – Create a job opportunity (protected)
- GET `/api/jobs` – Retrieve all job opportunities

### Profile APIs
- POST `/api/profile` – Create student profile (protected)

---

## Local Setup Instructions

### Prerequisites
- Node.js (LTS version)
- PostgreSQL
- Git

---

### Backend Setup

```bash
cd backend
npm install
npm run dev

Backend runs on:
http://localhost:5000

Frontend Setup

Open a new terminal:

cd frontend
npm install
npm start


Frontend runs on:

http://localhost:3000


Tools and Utilities

Git and GitHub for version control and collaboration

Visual Studio Code for development

Thunder Client or CURL for API testing

pgAdmin for PostgreSQL database management

Future Enhancements

AI-based job matching and recommendation system

Resume parsing and skill extraction

Mock interview chatbot for student preparation

Notification system for matched opportunities

Analytics and reporting dashboard for administrators

Team Collaboration

Single repository containing both frontend and backend

Clear folder-based separation of frontend and backend code

REST-based communication between frontend and backend

Scalable and maintainable project architecture