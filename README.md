# Civiq AI - Intelligence Platform

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109-009688.svg)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-AI-orange)
![Google Cloud BigQuery](https://img.shields.io/badge/BigQuery-Data-blue)

Civiq AI is an intelligent civic intelligence platform designed to empower policymakers, emergency responders, and civic leaders with actionable insights. Powered by a multi-agent AI architecture using Google's Gemini models and BigQuery public datasets, Civiq AI transforms massive global datasets into localized, proactive intelligence across 8 critical civic domains.

## Overview

Civiq AI uses a sophisticated multi-agent pipeline to process natural language queries:
1. **Orchestrator Agent**: Routes queries and manages the execution flow.
2. **Data Agent**: Translates natural language into valid BigQuery SQL to fetch live public data.
3. **Analysis Agent**: Processes time-series data, detects anomalies, and forecasts trends.
4. **Insight Agent**: Synthesizes statistical data into a contextual, actionable narrative.
5. **Recommendation Agent**: Generates concrete actions based on insights.

## Features

- **8 Core Civic Domains**: Built-in support for Disaster Response, Healthcare, Energy, Public Safety, Environment, Education, Urban Mobility, and Food Security.
- **Dynamic Data Fetching**: Real-time natural language to SQL translation for Google Cloud BigQuery public datasets.
- **Multi-Agent Pipeline**: Specialized agents working concurrently to fetch data and stream AI-generated narratives.
- **Interactive UI**: A rich Next.js dashboard featuring live risk maps, dynamic charts, and AI chat interfaces with Tailwind CSS and Framer Motion.
- **Live Streamed Responses**: Token-by-token streaming of the AI's analysis for immediate feedback.

## Project Structure

```text
civiq-ai/
├── backend/                  # FastAPI Backend (Python)
│   ├── agents/               # Multi-Agent Pipeline Components
│   ├── models/               # Pydantic Schemas & Data Models
│   ├── routers/              # API Endpoints (Chat, Actions)
│   ├── services/             # Core Services (Gemini API, BigQuery API)
│   ├── main.py               # Application Entry Point
│   ├── config.py             # Environment Configuration
│   └── requirements.txt      # Python Dependencies
└── frontend/                 # Next.js Frontend (React)
    ├── src/
    │   ├── app/              # Next.js App Router & Pages
    │   ├── components/       # Reusable UI Components
    │   ├── context/          # React Context (Chat, UI, Theme)
    │   ├── hooks/            # Custom React Hooks
    │   └── lib/              # Utility Functions & Constants
    ├── public/               # Static Assets (Images, Icons)
    ├── tailwind.config.ts    # Tailwind CSS Configuration
    └── package.json          # Node Dependencies
```

## Setup & Installation

### Prerequisites
- Node.js (v18+)
- Python 3.9+
- Google Cloud Project with BigQuery enabled
- Gemini API Key

### Backend Setup
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environment variables in `.env`:
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   GOOGLE_CLOUD_PROJECT="your_gcp_project_id"
   ```
5. Run the FastAPI server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### Frontend Setup
1. Navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables in `.env.local`:
   ```env
   NEXT_PUBLIC_API_URL="http://localhost:8000"
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## Usage

1. Open `http://localhost:3000` in your browser.
2. Select a civic domain (e.g., Disaster Response, Healthcare) from the left sidebar.
3. Use the chat interface to ask questions about current risks or trends (e.g., "What are the current flood risk levels in Southeast Asia?").
4. Civiq AI will automatically query relevant BigQuery public datasets, analyze the results, and stream an actionable response alongside live metrics and charts.

## License

This project is licensed under the MIT License.
