# AI Content Generation Web Application

A full-stack web application to generate AI-powered content using Generative AI APIs.

## Tech Stack
- **Backend:** Python, FastAPI, SQLAlchemy, SQLite, JWT Auth
- **Frontend:** React.js
- **AI:** OpenAI API (mock implementation included — swap in your API key)

## Features
- Secure JWT-based user authentication (register/login)
- Generate 4 content types: Blog Post, Social Media, Email, Code
- Content management: save, view, delete generated assets
- Database storage for all generated content per user

## Project Structure
```
ai-content-generator/
├── backend/
│   ├── main.py          # FastAPI app + all routes
│   ├── database.py      # SQLAlchemy models (User, ContentAsset)
│   ├── auth.py          # JWT + password hashing
│   └── requirements.txt
└── frontend/
    └── src/
        └── App.jsx      # React frontend (single-file)
```

## Setup

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```
API runs at: http://127.0.0.1:8000
Docs at: http://127.0.0.1:8000/docs

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## To use real OpenAI API
In `backend/main.py`, replace `mock_generate()` with:
```python
import openai
client = openai.OpenAI(api_key="YOUR_API_KEY")

def generate_with_openai(prompt, content_type):
    response = client.chat.completions.create(
        model="gpt-3.5-turbo",
        messages=[{"role": "user", "content": f"Generate a {content_type} about: {prompt}"}]
    )
    return response.choices[0].message.content
```
