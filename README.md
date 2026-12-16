# PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS

<p align="left">
  <a href="https://pathflower.vercel.app" target="_blank">
    <img src="https://img.shields.io/badge/Live%20Demo-pathflower.vercel.app-4f46e5?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <img src="https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind v4" />
  <img src="https://img.shields.io/badge/Supabase-Auth%20%26%20RLS-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Gemini%20AI-Interactions%20API-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Tests-66%20Passing%20(Vitest)-10B981?style=for-the-badge&logo=vitest&logoColor=white" alt="66 Vitest Passing" />
</p>

> **Live Production App:** [https://pathflower.vercel.app](https://pathflower.vercel.app) *(Zero-friction 30-second Guest Sandbox — no sign-up required, includes 2 live Gemini AI tries/day).*
>
> **Vietnamese Summary:** Nền tảng SaaS lập lịch học, đi làm & ôn thi chuẩn khoa học dành cho sinh viên và GenZ — kết hợp **Phòng Ôn Thi AI kiểu NotebookLM** (đọc PDF/Slide, hỏi đáp bám sát tài liệu, thi thử bấm giờ, Flashcard SM-2), **Bộ xếp lịch đa ràng buộc theo nhịp sinh học** và **Đa nền tảng (Web PWA · Android Capacitor · Chrome Extension)**.

---

## Why PathFlow AI?

Most students and young professionals juggling classes, part-time shifts, exams, and personal life burn out because traditional calendars and Notion templates require tedious manual scheduling and ignore human cognitive limits.

**PathFlow AI** solves this end-to-end:
- **Drop Slides/PDFs → Instant Exam Study Studio:** Extracts up to 25 PDF pages client-side (`pdfjs-dist`), then calls a secure Gemini AI proxy to generate structured summaries, mindmap branches, timed mock exams with explanations, grounded document Q&A, and **SuperMemo SM-2** flashcards.
- **Science-Backed Multi-Constraint Scheduler:** Automatically schedules hard subjects during biological energy peaks (Ultradian 90/20, Chronotype matching), inserts +24h Spaced Repetition reviews, protects 30% recovery/social buffer, and resolves collisions around fixed classes and work shifts.
- **1-Link Classmate Viral Sharing:** Encodes generated study packs (`?study_pack=...`) or roadmaps into compact UTF-8 Base64URL links so classmates can preview, import, and take mock exams in 1 click without logging in first.

---

## Key Engineering & Product Highlights

| Area | Implemented Capabilities |
| :--- | :--- |
| **NotebookLM-Style Study Studio** | Client-side PDF parsing (`pdfjs-dist`), live Gemini AI study pack generation, grounded Q&A chat citing page numbers, timed MCQ exam simulator with instant scoring & explanations, Exam Countdown, and 1-click auto-scheduling of revision blocks around fixed shifts. |
| **Cognitive-Science Algorithms** | Multi-constraint weekly auto-scheduler (`scheduler.ts`), SuperMemo **SM-2** spaced repetition (`srs.ts`), Cognitive Burnout Radar (`burnoutRadar.ts`), 7-day drag-and-drop Timeline with automatic conflict resolution, and Vietnamese natural-language Quick Command (`Ctrl+K`) & Voice Re-Planner. |
| **Custom SVG Data Visualizations** | Hand-crafted zero-dependency SVG components: Apple-Watch-style **4-Pillar Concentric Activity Rings** (`PillarRingsCard`), **24h Circadian Energy Wave Spline Chart** plotting today's blocks (`EnergyWaveChart`), and an animated time-of-day **2D Floating Island Focus Garden** (`LivingGardenScene`). |
| **Immersive Focus Sanctuary** | Fullscreen Deep Focus mode with a real-time **4-channel Web Audio API synthesizer** (Rain, Brown Noise, 40Hz Alpha Binaural Beat, Cafe ambiance — zero external audio files), Canvas confetti celebration, and dynamic tree planting synced via custom DOM events. |
| **Adaptive UX & Themes** | 3 emotional themes (**Light**, **Matcha Calm Eye-Care** for low-glare long study sessions, **Midnight Dark**), streamlined 5-hub navigation, offline-first cache with automatic online resync, Undo Toast, and responsive mobile bottom navigation (`0px` horizontal overflow at `390×844`). |
| **Cross-Platform & Ecosystem** | Installable **PWA**, native **Android** project via Capacitor 9 (`@capacitor/local-notifications`, `@capacitor/status-bar`), **Chrome Extension** New Tab dashboard, Google/Apple Calendar `.ics` export, Telegram morning digest (`/api/notify`), and VietQR payment webhook (`/api/payment`). |

---

## System Architecture

```mermaid
flowchart LR
  subgraph Client["Client Layer (Web PWA · Android Capacitor · Chrome Extension)"]
    UI["React 19 + TypeScript + Tailwind v4\n(React.lazy Code-Splitting)"]
    PDF["pdfjs-dist Worker\n(Client-Side PDF Extraction)"]
    AUDIO["Web Audio API\n(4-Channel Focus Synth)"]
    CACHE["Offline-First Cache\n(LocalStorage + Auto-Resync)"]
    UI --> PDF
    UI --> AUDIO
    UI --> CACHE
  end

  subgraph Edge["Vercel Edge & Serverless API (6 OWASP Headers)"]
    AI["/api/ai\nJWT + Guest IP Rate-Limit Proxy"]
    ACC["/api/account\nJWT-Verified Self-Delete"]
    PAY["/api/payment\nVietQR / SePay Webhook"]
    NOTIF["/api/notify\nTelegram Daily Digest"]
  end

  subgraph Cloud["Managed Services"]
    GEMINI["Google Gemini API\n(@google/genai Interactions API)"]
    SB["Supabase\nAuth + PostgreSQL RLS"]
    TG["Telegram Bot API"]
  end

  UI -- "HTTPS + Bearer JWT / Guest" --> AI
  UI -- "HTTPS + Bearer JWT" --> ACC
  UI -- "Direct RLS-Protected Sync" --> SB
  AI -- "Server API Key + Failover" --> GEMINI
  AI -- "Quota Check" --> SB
  ACC -- "Admin Wipe" --> SB
  PAY -- "Upgrade Plan" --> SB
  NOTIF --> TG
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React `19.3`, TypeScript (strict), Vite `8.4`, Tailwind CSS `v4.3`, Lucide Icons |
| **AI & Document Processing** | `@google/genai` `3.9` (Interactions API — `gemini-3.5-flash-lite` & `gemini-3.8-flash`), `pdfjs-dist` `6.5` |
| **Backend & Database** | Vercel Serverless Functions (`@vercel/node`), Supabase Auth + PostgreSQL with Row-Level Security (RLS) |
| **Mobile & Browser** | Capacitor `9.2` (`@capacitor/android`, `local-notifications`, `status-bar`), Chrome Manifest V3 Extension |
| **Testing & Quality** | Vitest `5.1` (**66 automated unit tests across 5 test suites**), TypeScript strict compile checks |

---

## Security, Performance & Engineering Standards

- **Zero Client-Side Secret Exposure:** All Gemini AI requests route through `/api/ai`; Supabase database tables enforce strict **Row-Level Security (RLS)** so users can only access their own workspace.
- **Guest Anti-Abuse & Fair Quota:** Unauthenticated Guest users get **2 live Gemini AI tries/day rate-limited by IP**, while authenticated Free accounts get 5/day verified against Supabase with graceful deterministic local fallbacks when offline.
- **OWASP Hardening (`vercel.json`):** Ships all 6 production headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- **Store Compliance Ready:** Includes `/privacy`, `/terms`, and self-service JWT-verified `/delete-account` (`DELETE /api/account`), plus native store billing guards (`canShowExternalWebCheckout`) for Google Play / App Store rules.
- **Bundle Optimization:** Heavy views, modals, PDF worker, and GenAI SDK are code-split via `React.lazy` & dynamic `import()`, keeping initial load fast (`tsc && vite build` completes in ~300ms with 0 warnings).

---

## Project Structure

```text
├── api/                         # Vercel Serverless API (ai.ts, account.ts, payment.ts, notify.ts)
├── src/
│   ├── components/              # Editorial Bento Overview, StudyStudioView, TimelineView, SVG Charts, Modals
│   ├── services/                # aiService, studyStudioService, serverAiClient, cloudSync, importService
│   ├── utils/                   # scheduler, srs (SM-2), burnoutRadar, voiceReplanner, ambientAudio, studyPackShare
│   │   └── __tests__/           # 66 Vitest unit tests (core, v3, v4, v5, v7)
│   ├── data/                    # 12 community roadmap templates & cognitive-science study protocols
│   └── types/                   # Strict TypeScript domain models
├── android/                     # Capacitor Android native wrapper (app.pathflow.ai)
├── chrome-extension/            # Chrome Web Store Manifest V3 New Tab extension
├── supabase/                    # PostgreSQL schema, RLS policies & plan upgrade migrations
└── vercel.json                  # Serverless maxDuration, SPA rewrites & OWASP CSP/HSTS headers
```

---

## Local Development & Verification

```bash
# 1. Install dependencies
npm install

# 2. Run development server (http://localhost:5173)
npm run dev

# 3. Run full automated unit test suite (66 tests)
npm test

# 4. Type-check & build production bundle
npm run build

# 5. Build web assets & sync native Android Capacitor project
npm run mobile:sync

# 6. Package Chrome Web Store extension zip
npm run ext:package
```

### Environment Variables (`.env` / Vercel Dashboard)

Create a local `.env` file (never commit secrets):

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
GEMINI_API_KEY=your_server_side_gemini_api_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_for_webhooks
```

---

## License

Built by [Imlogndev](https://github.com/Imlogndev). All rights reserved.
