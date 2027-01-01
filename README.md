# NexaAI

NexaAI is a full-stack AI productivity platform built with **Next.js**, **FastAPI**, **MongoDB**, and **Google Gemini**. It combines JWT-protected task management, persistent AI chat with Markdown rendering, and a local multi-PDF RAG (Retrieval-Augmented Generation) pipeline with page-level citations.

## Features
- **Authentication:** User registration, login, JWT-based auth, and protected dashboard routes.
- **Task Manager:** Full CRUD operations with completion toggling stored in MongoDB.
- **AI Chat Assistant:** Gemini-powered chat with persistent conversation history and Markdown rendering (`react-markdown`).
- **Multi-PDF RAG Library:** Upload PDFs once, automatically extract and chunk text per page, generate embeddings with `gemini-embedding-001`, run local cosine similarity search across one or all documents, view source citations (filename, page, match score), and delete PDFs cleanly.

## Tech Stack
- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, `react-markdown`
- **Backend:** FastAPI, Motor (async MongoDB), PyPDF, Google GenAI SDK (`google-genai`)
- **Database:** MongoDB (local or Atlas)

## Setup Instructions

### 1. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt