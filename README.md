# ⚡ QuizPulse AI

### AI-Powered Quiz Generation Studio & Real-Time Interactive Assessment Platform

Transform learning materials into intelligent assessments with AI-powered quiz generation, PDF-based question extraction, and interactive multiplayer quiz sessions.

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15.5.10-black?style=for-the-badge&logo=nextdotjs" alt="Next.js"/>
  <img src="https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi" alt="FastAPI"/>
  <img src="https://img.shields.io/badge/Google-Gemini-4285F4?style=for-the-badge&logo=googlegemini" alt="Google Gemini"/>
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase" alt="Supabase"/>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
</p>

---

## Overview

**QuizPulse AI** is a full-stack educational assessment platform designed to simplify quiz creation and improve learning engagement.

Powered by **Google Gemini AI**, the platform enables educators and learners to generate structured quizzes from topics, learning objectives, and uploaded PDF documents. It also provides interactive multiplayer quiz sessions, quiz management, and assessment analytics.

By combining Generative AI with real-time assessment capabilities, QuizPulse AI transforms traditional quiz creation into a smarter and more engaging learning experience.

## Key Features

### 🧠 AI-Powered Quiz Generation
- Generate multiple-choice questions from any topic.
- Create assessments based on specific learning objectives.
- Customize difficulty levels and question counts.
- Generate grade-level-appropriate questions.

### 📄 PDF-to-Quiz Conversion
- Upload lecture notes and educational PDF documents.
- Extract relevant information from learning materials.
- Automatically generate quizzes based on uploaded content.

### 🎮 Live Multiplayer Quiz Sessions
- Host interactive quiz sessions.
- Enable participants to join live assessments.
- Track participant activity and quiz progress.
- Support collaborative classroom and workshop assessments.

### 📚 Quiz Library Management
- Save generated quizzes.
- Edit and organize assessments.
- Access previously created quizzes.

### 📊 Assessment Analytics
- Track quiz performance.
- Review assessment results.
- Monitor participant performance across sessions.

### 🔐 Secure Authentication
- User authentication powered by Supabase Auth.
- Persistent user sessions.
- Secure integration between frontend and backend services.

---

## System Architecture

QuizPulse AI follows a decoupled full-stack architecture that separates the frontend, backend, database, and AI services.

```mermaid
flowchart TD
    A[Educator / Student]

    A --> B[Next.js 15 Frontend]
    B -->|Authentication| C[(Supabase Auth)]
    B -->|REST API Requests| D[FastAPI Backend]

    D -->|AI Quiz Generation| E[Google Gemini AI]
    D -->|Database Operations| F[(Supabase PostgreSQL)]

    E --> D
    D --> B
    B --> G[Quiz Studio & Live Sessions]
```

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js 15, React, TypeScript |
| Backend | Python 3.11, FastAPI |
| AI Integration | Google Gemini API |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| API Communication | REST API |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |
| Version Control | Git, GitHub |

## Application Workflow

1. **Input:** Educators provide a topic, learning objectives, or upload a PDF.
2. **Processing:** The FastAPI backend processes the request and communicates with Google Gemini AI.
3. **Generation:** Gemini generates structured assessment questions based on the provided content.
4. **Management:** Users can save, edit, and organize generated quizzes.
5. **Engagement:** Educators can host interactive multiplayer quiz sessions.
6. **Analysis:** Assessment results help track participant performance.

## Project Highlights

- Integrated Generative AI into an educational assessment workflow.
- Built a decoupled frontend and backend architecture.
- Implemented PDF-based educational content processing.
- Integrated Supabase for authentication and persistent data storage.
- Deployed frontend and backend independently using cloud platforms.
- Combined automated quiz generation with interactive assessment capabilities.

## Live Application

- **Frontend:** [QuizPulse AI](quizpulse-jwqty23zx-shreya-projects3.vercel.app)
- **Backend API:** [FastAPI Backend](https://quizpulse-iss4.onrender.com)

## Author

**Shreya Princy**

Computer Science Engineering Student | AI & Full-Stack Development

- GitHub: [@shreya36-ship-it](https://github.com/shreya36-ship-it)

---

<p align="center">
  <b>QuizPulse AI</b><br/>
  Making assessments smarter with Generative AI.
</p>
