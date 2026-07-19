# ⚽ Tournament Companion

> **AI-powered fan & volunteer companion for FIFA World Cup 2026™**
>
> Real-time multilingual translation · Stadium wayfinding · Smart egress transit sync

![Next.js](https://img.shields.io/badge/Next.js_14-black?style=for-the-badge&logo=next.js&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Google Cloud](https://img.shields.io/badge/Google_Cloud-4285F4?style=for-the-badge&logo=googlecloud&logoColor=white)
![Vertex AI](https://img.shields.io/badge/Vertex_AI-FF6F00?style=for-the-badge&logo=google&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Python](https://img.shields.io/badge/Python_3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)

---

## 🎯 Problem Statement

The FIFA World Cup 2026 will be hosted across **16 stadiums in 3 countries** (USA, Mexico, Canada), welcoming millions of fans speaking dozens of languages. Volunteers need tools to:

1. **Communicate** with fans in any language — instantly.
2. **Navigate** fans through massive, complex stadium interiors.
3. **Coordinate** post-match egress across transit systems in real time.

**Tournament Companion** solves all three with a GenAI-powered progressive web application.

---

## ✨ Features

### 🌐 Universal Multilingual Translation Node
- Real-time bidirectional voice/text translation between volunteers and fans
- WebSocket streaming for low-latency conversational flow
- Support for 25+ languages with automatic language detection
- Powered by **Gemini 2.5 Flash** via Vertex AI

### 🧭 Hyper-Local Stadium Navigation
- Interactive SVG stadium map with sector-level wayfinding
- Dijkstra-based shortest path routing with accessibility filters
- Wheelchair-accessible routes, elevator prioritization, and ramp detection
- Conversational AI queries ("Where is the nearest restroom from Gate B?")
- Powered by **Gemini 3.5 Flash** with 1M context RAG

### 🚇 Smart Transit Sync
- AI-generated post-match egress strategies
- Real-time crowd density monitoring and gate recommendations
- Multi-modal transit coordination (metro, bus, rideshare, pedestrian)
- Emergency contingency routing via **Gemini 3.5 Pro** deep reasoning

### ♿ Accessibility-First Design
- WCAG 2.1 AA compliant with 4.5:1+ contrast ratios
- Adjustable text scaling (100%–150%)
- High contrast mode for outdoor sunlight viewing
- `prefers-reduced-motion` support
- Full keyboard navigation and screen reader compatibility

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js 14)                │
│              Firebase App Hosting / CDN                 │
│                                                         │
│  ┌──────────┐ ┌──────────────┐ ┌────────────────────┐  │
│  │ Landing  │ │ Translation  │ │ Stadium Navigator  │  │
│  │  Page    │ │    Hub       │ │  (SVG + Dijkstra)  │  │
│  └──────────┘ └──────────────┘ └────────────────────┘  │
│  ┌──────────────┐ ┌──────────────────────────────────┐  │
│  │ Transit Sync │ │ Accessibility Controls (A11y)    │  │
│  └──────────────┘ └──────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────────┘
                       │ REST / WebSocket
┌──────────────────────▼──────────────────────────────────┐
│                   BACKEND (FastAPI)                      │
│               Google Cloud Run (auto-scale)             │
│                                                         │
│  ┌──────────────┐ ┌──────────────┐ ┌────────────────┐  │
│  │  Gemini AI   │ │  Navigation  │ │  Transit/Egress│  │
│  │  Router      │ │  Service     │ │  Service       │  │
│  └──────────────┘ └──────────────┘ └────────────────┘  │
│  ┌──────────────┐ ┌──────────────────────────────────┐  │
│  │  Maps Layer  │ │  Rate Limiter / Session Manager  │  │
│  └──────────────┘ └──────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│                  GOOGLE CLOUD PLATFORM                   │
│                                                         │
│  Vertex AI (Gemini)  ·  Firestore  ·  Cloud Memorystore│
│  Maps Platform  ·  Cloud Run  ·  Firebase App Hosting   │
└─────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
Tournament-Companion/
├── frontend/                    # Next.js 14 (App Router)
│   ├── app/
│   │   ├── layout.tsx           # Root layout with viewport config
│   │   ├── page.tsx             # Main page with landing + dashboard
│   │   ├── providers.tsx        # Accessibility context provider
│   │   ├── globals.css          # Design system (CSS variables + animations)
│   │   └── components/
│   │       ├── LandingPage.tsx          # Animated hero with football SVG
│   │       ├── AccessibilityControls.tsx # Text scale + contrast toggle
│   │       ├── TranslationHub.tsx       # Real-time translation interface
│   │       ├── StadiumNavigator.tsx      # Interactive SVG stadium map
│   │       └── TransitSync.tsx          # Egress transit coordination
│   ├── public/
│   │   └── service-worker.js    # Offline PWA support
│   ├── next.config.mjs          # API proxy rewrites to backend
│   └── package.json
│
├── backend/                     # FastAPI (Python 3.11+)
│   ├── app/
│   │   ├── main.py              # API routes, WebSocket, CORS, rate limiting
│   │   ├── config.py            # Environment configuration
│   │   ├── models/
│   │   │   └── schemas.py       # Pydantic request/response models
│   │   └── services/
│   │       ├── gemini_service.py      # Vertex AI Gemini model router
│   │       ├── navigation_service.py  # Dijkstra pathfinding engine
│   │       ├── maps_service.py        # Google Maps Platform integration
│   │       └── transit_service.py     # Egress & transit sync logic
│   ├── tests/
│   │   └── test_api.py          # Pytest suite (9 tests)
│   ├── Dockerfile               # Cloud Run container
│   ├── requirements.txt
│   └── .env.example             # Environment variable template
│
└── .agents/                     # UI/UX Pro Max design skill
    └── skills/
        └── ui-ux-pro-max/       # Design system database & scripts
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 14 (App Router) | SSR, routing, React components |
| **Styling** | Vanilla CSS + CSS Variables | Design tokens, glassmorphism, animations |
| **Typography** | Bebas Neue + Source Sans 3 | Athletic display headers + readable body |
| **Backend** | FastAPI (Python) | REST API, WebSocket, async services |
| **AI/ML** | Vertex AI (Gemini) | Translation, navigation, logistics reasoning |
| **Database** | Firestore | Real-time session state |
| **Cache** | Cloud Memorystore (Redis) | Prompt caching, rate limiting |
| **Maps** | Google Maps Platform | Indoor Maps API, Routes API |
| **Hosting** | Firebase App Hosting | Frontend CDN + SSR |
| **Compute** | Google Cloud Run | Auto-scaling backend containers |
| **Design** | UI/UX Pro Max Skill | 67 styles, 161 palettes, 57 font pairings |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18.x
- **Python** ≥ 3.11
- **Google Cloud** project with Vertex AI API enabled

### 1. Clone the repository

```bash
git clone https://github.com/arnabbhattacharjee1/Tournament-Companion.git
cd Tournament-Companion
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
.\venv\Scripts\activate
# Activate (macOS/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your GCP Project ID and credentials

# Start the backend server
uvicorn backend.app.main:app --host 127.0.0.1 --port 8080
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

### 4. Open in browser

Navigate to [http://localhost:3000](http://localhost:3000)

---

## 🧪 Testing

### Backend Tests

```bash
cd backend
python -m pytest tests/ -v
```

**Result:** 9/9 tests passing ✅

### Frontend Build Verification

```bash
cd frontend
npm run build
```

**Result:** Compiled successfully with 0 warnings ✅

---

## 🔑 Environment Variables

Create a `backend/.env` file using the template:

| Variable | Description | Required |
|----------|-------------|----------|
| `GCP_PROJECT_ID` | Google Cloud project ID | ✅ |
| `GCP_LOCATION` | Vertex AI region (e.g. `us-central1`) | ✅ |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to service account JSON | ✅ |
| `FIRESTORE_DATABASE` | Firestore database name | Optional |
| `REDIS_HOST` | Memorystore Redis host | Optional |
| `CORS_ORIGINS` | Allowed frontend origins | Optional |

---

## 🎨 Design System

The UI follows the **Vibrant & Block-based** design pattern optimized for sports/event applications:

- **Color Palette:** Deep Royal Blue (`#1E40AF`), Electric Blue (`#3B82F6`), Pitch Green (`#16A34A`)
- **Typography:** Bebas Neue (headers) + Source Sans 3 (body)
- **Effects:** Glassmorphic panels, hover lift transitions, block-styled tabs
- **Animations:** Football bounce/spin, floating particles, content stagger reveals
- **Accessibility:** High contrast mode, adjustable text scaling, reduced motion support

---

## 🤖 GenAI Model Routing

| Use Case | Model | Rationale |
|----------|-------|-----------|
| Voice Translation | `gemini-2.5-flash` | Low-latency bidirectional audio streaming |
| Navigation / RAG | `gemini-3.5-flash` | 1M context window, high throughput |
| Emergency Logistics | `gemini-3.5-pro` | Deep reasoning for contingency planning |

---

## 📜 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgements

- **FIFA World Cup 2026™** — Inspiration and problem domain
- **Google Cloud & Vertex AI** — AI infrastructure and model serving
- **UI/UX Pro Max** — Design system recommendations and skill framework

---

<p align="center">
  Built with ❤️ for FIFA World Cup 2026<br>
  <strong>Tournament Companion</strong> — Making every fan feel at home.
</p>