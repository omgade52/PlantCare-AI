# PlantCare AI

AI-assisted plant leaf disease detection, Grad-CAM visual explainability, verified disease knowledge, and dual grounded AI assistants (**Prediction Assistant** + **Farming PDF RAG Assistant**).

> **Decision-Support Disclaimer:** PlantCare AI is an AI decision-support tool, not a substitute for certified agricultural diagnosis. Always confirm visual symptoms and consult a local agricultural extension officer before applying chemical treatments.

---

## Key Features

- **Leaf Disease Scanner (`#/scanner`):**
  - PyTorch `EfficientNetB0` classifier trained on **38 PlantVillage classes** across 14 crops.
  - **Grad-CAM Visual Attention Map:** Highlights leaf regions influencing the prediction (with Original vs. AI Heatmap toggle).
  - **OOD & Quality Guards:** Flags blurry/blank images (`blurry_or_low_detail`), non-foliage images (`non_leaf_likely`), low confidence (`< 60%`), ambiguous top-2 margins, and high-entropy predictions.
  - **Print / Save Report:** Clean print-friendly diagnosis summary.
- **Prediction Assistant Chatbot:**
  - Diagnosis-scoped Q&A grounded strictly in verified disease records (powered by **Gemini** / **Groq** or deterministic fallback).
- **Farming AI PDF Assistant (`#/farming-ai`):**
  - Pre-loaded with the **112-page FAO Potato Integrated Pest Management** manual (`Backend/app/data/farming_guide.pdf`).
  - Supports per-session custom `.pdf` uploads (`X-Session-ID`), TF-IDF passage retrieval, and clickable **Page** source citations.
- **Plant Disease Library (`#/diseases`):**
  - Searchable, crop-filterable encyclopedia for all 38 supported classes with an editorial detail view.

---

## Repository Structure (Where to Edit Anything)

```text
Plant_Diases_prediction/
├── Backend/
│   ├── app/
│   │   ├── api/v1/routes.py                  # REST endpoints (/api/v1/*) & rate limiter
│   │   ├── data/
│   │   │   ├── disease_knowledge.json        # Verified symptoms, prevention & treatment (38 classes)
│   │   │   └── farming_guide.pdf             # Default PDF indexed by Farming AI
│   │   ├── modules/
│   │   │   ├── chatbots/
│   │   │   │   ├── pdf_rag_chatbot.py        # Farming PDF RAG chatbot (per-session index)
│   │   │   │   └── prediction_chatbot.py     # Diagnosis-scoped assistant
│   │   │   ├── disease_knowledge/            # Repository interface + JSON store
│   │   │   ├── image_processing/processor.py # Pillow validation, transforms & blur/foliage checks
│   │   │   ├── model_management/             # Model interface + EfficientNetB0 & Grad-CAM loader
│   │   │   ├── prediction/service.py         # End-to-end prediction & uncertainty orchestration
│   │   │   └── recommendations/              # LLMClient (Gemini/Groq) & GroundedExplainer
│   │   ├── __init__.py                       # Flask app factory (loads model once at startup)
│   │   └── config.py                         # Environment & threshold configuration
│   ├── tests/test_api.py                     # API, inference, OOD & chatbot test suite
│   ├── requirements.txt
│   └── run.py                                # Backend server entrypoint
├── Frontend/
│   ├── public/images/hero-leaf.jpg           # Landing & About page photography
│   ├── src/
│   │   ├── components/                       # Navbar, Footer, ImageUploader, PredictionResult,
│   │   │                                     # DiseaseInfo, PredictionChatPanel, ChatMessage
│   │   ├── pages/                            # LandingPage, Detection, DiseasesCatalog,
│   │   │                                     # FarmingChatPage, AboutPage
│   │   ├── services/api.js                   # Fetch client with timeouts & X-Session-ID
│   │   ├── styles.css                        # PlantCare AI design system & responsive styles
│   │   ├── App.jsx                           # Hash routing & persisted scanner state
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js                        # Dev proxy (/api -> http://localhost:5000)
├── Model_Artifacts/
│   ├── plantcare_ai_model.pth                # Trained EfficientNetB0 checkpoint (38 classes)
│   ├── class_mapping.json                    # Class name -> index mapping (0-37)
│   └── preprocessing.json                    # 224x224 RGB ImageNet normalization config
├── .env.example                              # Template for environment variables
└── .gitignore
```

---

## Quick Start for Friends (Run Locally on Any Laptop)

Follow these 4 simple steps to run **PlantCare AI** on your laptop.

### Prerequisites
- **Python 3.10+** ([python.org](https://www.python.org/downloads/))
- **Node.js 18+** ([nodejs.org](https://nodejs.org/))
- **Git** ([git-scm.com](https://git-scm.com/))

### Step 1: Download the Project
```bash
git clone https://github.com/omgade52/PlantCare-AI.git
cd PlantCare-AI
```
*(Or click **Code → Download ZIP** on GitHub, extract it, and open a terminal inside the folder.)*

### Step 2: Set Up Environment File (Optional for AI Chat)
The app works out of the box without an API key (using local grounded mode). To enable live Gemini or Groq AI chat, copy `.env.example` to `.env` and paste a free key:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```
**Mac / Linux:**
```bash
cp .env.example .env
```
Then edit `.env`:
```env
LLM_PROVIDER=gemini   # or groq
LLM_API_KEY=your_free_api_key_here
```

### Step 3: Install Dependencies (First Time Only)

**Windows (PowerShell):**
```powershell
python -m venv Backend\venv
.\Backend\venv\Scripts\pip.exe install -r Backend\requirements.txt
npm --prefix Frontend install
```

**Mac / Linux:**
```bash
python3 -m venv Backend/venv
./Backend/venv/bin/pip install -r Backend/requirements.txt
npm --prefix Frontend install
```

### Step 4: Start the Website

**Windows (PowerShell — 1 Command):**
```powershell
Start-Process powershell -ArgumentList "-NoExit", "-Command", ".\Backend\venv\Scripts\python.exe Backend\run.py"; npm --prefix Frontend run dev
```

**Mac / Linux (2 Terminals):**
- Terminal 1 (Backend): `./Backend/venv/bin/python Backend/run.py`
- Terminal 2 (Frontend): `npm --prefix Frontend run dev`

Open **http://localhost:5173** in your browser!
- **First startup note:** PyTorch loads the `EfficientNetB0` model (`16.5 MB`) and indexes the 112-page FAO PDF once at startup (~3–5 seconds).
- **Troubleshooting:** If the top-right badge says `Offline`, wait 5 seconds for the backend to finish loading and it will switch to `System Ready` automatically.

---

## Testing & Verification

```powershell
# Backend API, inference, OOD & chatbot tests
.\Backend\venv\Scripts\python.exe -m unittest Backend\tests\test_api.py -v

# Frontend production build
npm --prefix Frontend run build
```

---

## API Endpoints (`/api/v1`)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Service health, model metadata & knowledge count |
| `POST` | `/api/v1/predict` | Upload leaf image (`image`), returns prediction, Grad-CAM, care info |
| `GET` | `/api/v1/diseases` | List all 38 disease records (`?plant=` and `?healthy=` filters) |
| `GET` | `/api/v1/diseases/<id>` | Retrieve a single disease record |
| `GET` | `/api/v1/chat/farming/status` | Active PDF status for the current `X-Session-ID` |
| `POST` | `/api/v1/chat/farming/upload-pdf` | Upload & index a custom farming `.pdf` (`pdf`) |
| `POST` | `/api/v1/chat/farming` | Ask a question against the indexed farming PDF |
| `POST` | `/api/v1/chat/prediction` | Ask a follow-up question about a scan prediction |
