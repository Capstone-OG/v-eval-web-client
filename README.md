# V-Eval-Web_Client

> Multi-role **React 19 Single Page Application** delivering the complete student learning studio, teacher/director analytics & content governance workspace, and parent/admin portals for **V-Eval**.

- **Repository**: `https://github.com/Capstone-OG/v-eval-web-client.git`
- **Default Branch**: `main`

---

## Business Domain & Role Workspaces

`V-Eval-Web_Client` unifies five role-specific workspaces behind JWT role-based routing:

- **Student Workspace**:
  - **Interactive DAG Skill Tree**: Pan/zoom curriculum graph displaying locked, unlocked, priority, diagnostic-mastered, and P-L-A-R-completed states with prerequisite visibility.
  - **P-L-A-R Study Studio**: Guided 4-phase learning workspace (*Preview → Learn → Adaptive Practice → Reflect*) with integrated FX-580 calculator, math scratchpad, and live streaming **Socratic AI Tutor** drawer (with drag-and-drop question context).
  - **Unified 2-Pane Foundation Knowledge Reader**: Docs-grade textbook browser across 8 subjects and Grades 10–12 with persistent chapter/lesson tree, instant pattern switching, theory, worked examples, and Bloom-filtered self-check quizzes.
  - **Diagnostic & V-ACT Mock Exam Room**: Timed exam interface with passage layouts, score analytics, **0/1 Knapsack Score Prescriptions** (one-click promotion to P-L-A-R), and **SM-2 Mistake Notebook**.
- **Teacher & Branch Manager (Director) Workspace**:
  - **Class Skill Heatmaps & K-Means Micro-Clustering**: Visualizes class-wide competency matrices and auto-grouped 3–5 student remediation clusters.
  - **Governance & Content Operations**: Student roadmap approval, AI PDF exam/textbook ingestion, and question bank curation/approval.
- **Parent & Admin Workspace**:
  - Parent progress monitoring, early-warning alerts, tuition/payment visibility, and platform administration.

---

## Architecture & Technical Design

- **Gateway-Only API Layer**: All network calls route through modular service clients (`identityService`, `contentService`, `practiceService`, `aiService`) targeting `V-Eval-Gateway`, with centralized Bearer token attachment and automatic token refresh.
- **Mathematical & Visual Rendering Pipeline**:
  - **KaTeX (`MathText`)**: High-speed inline and display LaTeX rendering across questions, theory notes, and Socratic AI responses.
  - **JSXGraph**: Native interactive 2D coordinate geometry and 3D spatial visualization without static image limitations.
  - **MathLive**: Interactive math equation input and scratchpad support.
  - **Recharts**: Score prediction curves, mastery radar/bar charts, and class analytics visualizations.
- **Performance & Caching**:
  - Local memory + `localStorage` TTL caching for heavy textbook chunk trees and curriculum skill maps to keep navigation instant.
  - Production delivery via multi-stage Docker build served by Nginx with SPA fallback and Gateway reverse-proxy rules (`nginx.conf`).

---

## Tech Stack & Project Structure

- **Core**: React 19, Vite 8, Oxlint
- **UI & Motion**: Tailwind CSS v4, MUI v9, Radix UI, Framer Motion, Lucide Icons
- **STEM & Analytics**: KaTeX, MathLive, JSXGraph, Recharts

```text
V-Eval-Web_Client/
├── src/
│   ├── components/
│   │   ├── auth/           # Authentication, registration & OTP recovery
│   │   ├── common/         # MathText (KaTeX), JSXGraph, Scratchpad, shared primitives
│   │   ├── curriculum/     # 2-Pane Foundation Knowledge Reader & Textbook Ingest
│   │   ├── dashboard/      # Score Prediction, Prescriptions, Heatmaps, Alerts
│   │   ├── exam/           # Timed Diagnostic & V-ACT Mock Exam engine
│   │   └── roadmap/        # Interactive DAG Skill Tree & P-L-A-R Studio
│   ├── context/            # Auth & global session contexts
│   ├── services/           # Modular Gateway HTTP & SSE clients
│   ├── utils/              # Formatters, drag-to-AI helpers & utilities
│   └── App.jsx             # Role-based layout & navigation shell
├── nginx.conf              # Production SPA routing config
├── Dockerfile
└── package.json
```
