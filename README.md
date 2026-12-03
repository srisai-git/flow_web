# FocusFlow Web

**FocusFlow Web** is a React + TypeScript + Vite web application providing desktop, tablet, and mobile browser parity for the **FocusFlow** Android application (`com.simats.focusflow`). It connects directly to the existing PHP backend (`flow_backend`), MySQL database (`flow`), and local Groot AI Small Language Model service (`groot_ai`).

---

## 1. Project Overview

FocusFlow is a mindful productivity workspace designed to protect deep-work attention and build daily consistency. Both the Android app and React web app share the same user accounts, tasks, habits, focus sessions, distraction logs, streaks, preferences, and AI companion.

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend Web** | React 19, TypeScript 7, Vite 8, Tailwind CSS v4, React Router DOM v7, Axios, Lucide React |
| **Code Quality** | `tsc -b`, `oxlint` |
| **Android App** | Kotlin, Jetpack Compose, Material 3, Retrofit 2, Room, DataStore |
| **Backend API** | PHP 8 (PDO MySQL, REST JSON + Multipart uploads) on XAMPP Apache |
| **Database** | MySQL (`flow` database) |
| **AI / SLM Service** | Python FastAPI (`groot_ai/server.py`) running `Qwen/Qwen2.5-0.5B-Instruct` (+ optional PEFT LoRA adapter & Gemini fallback) |

---

## 3. System Architecture

```mermaid
flowchart LR
    Web["React + Vite Web App\n(localhost:5173)"] -->|"Vite Proxy /api/*"| PHP["PHP REST Backend\n(localhost/flow_backend)"]
    Android["Android App\n(Kotlin / Retrofit)"] -->|"HTTP JSON / Multipart"| PHP
    PHP -->|"PDO"| MySQL[("MySQL DB: flow")]
    PHP -->|"HTTP 127.0.0.1:8000"| Groot["FastAPI Groot AI\n(Qwen2.5-0.5B-Instruct)"]
```

- **No Duplicate Backend or Database**: All data is read from and persisted to the existing `flow_backend` PHP endpoints and `flow` MySQL database.
- **CORS & Proxy Alignment**: Development requests use Vite's `/api` proxy (`vite.config.ts`) targeting `VITE_BACKEND_TARGET`, and Axios sends only CORS-allowlisted headers (`Content-Type`, `Authorization`, `X-Requested-With`).

---

## 4. Folder Structure

```text
FocusFlow_Web/
├── .env                         # Local Vite environment variables
├── .env.example                 # Environment variable template
├── vite.config.ts               # Vite config + /api & /flow_backend/uploads proxy
├── package.json                 # Dependencies & scripts (dev, build, lint, preview)
└── src/
    ├── components/
    │   ├── brand/               # FocusFlowLogo, GrootAvatar, FocusShieldBadge
    │   └── ui/                  # Button, Input, Select, Switch, Checkbox, Badge, Card, Table, Modal, Skeleton, ToastContainer
    ├── hooks/                   # useAuth, useAppStore, useToast, useDebouncedValue
    ├── layouts/                 # AppShellLayout, Sidebar, Navbar, MobileBottomBar, AuthLayout, OnboardingLayout, SignOutButton
    ├── pages/
    │   ├── auth/                # WelcomePage, LoginPage, SignupPage, ForgotPasswordPage, OnboardingPage
    │   ├── activities/          # TasksSection (CRUD + AI Split), HabitsSection (Routine + Charts)
    │   ├── dashboard/           # FocusTrendChart, StreakModal
    │   ├── DashboardPage.tsx
    │   ├── TimerPage.tsx
    │   ├── ActivitiesPage.tsx
    │   ├── InsightsPage.tsx
    │   ├── GrootAiPage.tsx
    │   ├── ProfilePage.tsx
    │   ├── EditProfilePage.tsx
    │   ├── NotificationsPage.tsx
    │   ├── DataAiPage.tsx
    │   ├── ExportPage.tsx
    │   ├── AboutPage.tsx
    │   └── DesignSystemPage.tsx
    ├── routes/                  # AppRoutes.tsx (React.lazy code-split), RouteGuards.tsx, paths.ts
    ├── services/                # apiClient.ts + auth, dashboard, task, habit, focus, insights, groot, profile services
    ├── store/                   # AuthProvider, AppProvider, ToastProvider
    ├── types/                   # api.ts & domain.ts TypeScript contracts
    └── utils/                   # authValidation.ts, imageUrl.ts, constants.ts, cn.ts
```

---

## 5. Android and Web Feature Comparison

| Feature / Module | Android (`FOCUSFLOW`) | Web (`FocusFlow_Web`) | Notes |
|---|---|---|---|
| **Welcome / Auth** | `WelcomeStartScreen`, `LoginScreen`, `SignupScreen`, `ForgotPasswordScreen`, `AccountRecoveryScreen` | `WelcomePage`, `LoginPage`, `SignupPage`, `ForgotPasswordPage` | Shared MySQL `users` table; no OTP screen/API exists in either platform |
| **Onboarding** | `MakeItYoursScreen` | `OnboardingPage` (`/onboarding`) | Saves `primary_goal`, `daily_focus_goal_minutes`, `preferred_focus_duration` |
| **Dashboard** | `DashboardScreen` | `DashboardPage` (`/dashboard`) | Focus Readiness ring, KPI cards, 7-day trend chart, Priorities, Habits, Recent Sessions `DataTable`, Streak Modal |
| **Focus Timer** | `TimerScreen` + `FocusTimerService` | `TimerPage` (`/timer`) | Focus/Short/Long Break, 1–720m presets, task link, session logging, Web Audio chime, fullscreen |
| **Strict Focus Mode** | `AccessibilityService` app blocking | Tab `visibilitychange` monitor + distraction prompt | Browser security cannot block OS apps (see Known Limitations) |
| **Tasks & AI Breakdown** | `TasksScreen` (`tasks.php`, `tasks/breakdown.php`) | `TasksSection` (`/activities/tasks`) | Today/Upcoming/Completed/All filters, debounced search, CRUD, AI Split subtasks |
| **Habits & Streaks** | `HabitsScreen` (`habits.php`, `streaks.php`) | `HabitsSection` (`/activities/habits`) | Daily check-ins, streaks, 7-day & 4-week consistency charts |
| **Insights & Distractions** | `InsightsScreen`, `FocusTimeAnalysisScreen`, `DistractionAnalysisScreen` | `InsightsPage` (`/insights`, `/insights/focus`, `/insights/distractions`) | Hourly focus distribution, 4-week momentum, distraction category breakdown & logging |
| **Groot AI** | `GrootAiScreen` (`ask_groot.php`) | `GrootAiPage` (`/groot`) | Persistent local chat history, formatted replies, Stop/Retry, structured action execution, transcript export |
| **Profile & Avatar Upload** | `ProfileScreen`, `EditProfileScreen` | `ProfilePage`, `EditProfilePage` (`/profile`, `/profile/edit`) | Multipart `FormData` upload (`avatar`), presets, preferences, Reset Stats |
| **Notifications & Data/AI** | `NotificationsScreen`, `DataAiPreferencesScreen` | `NotificationsPage`, `DataAiPage` | Reminder preferences + Web Notification API test alert |
| **Export & About** | `ExportDataScreen`, `AboutFlowScreen` | `ExportPage`, `AboutPage` (`/export`, `/about`) | Full CSV & TXT download + live `health.php` diagnostics |

---

## 6. API Integration Documentation

All API calls are routed through `src/services/apiClient.ts` (`VITE_API_BASE_URL=/api` -> `http://localhost/flow_backend/`):

| Service | Endpoints Used |
|---|---|
| `authService` | `POST login.php`, `POST register.php`, `POST auth/reset_password.php` |
| `dashboardService` | `GET health.php`, `GET get_dashboard.php` |
| `taskService` | `GET tasks.php`, `GET tasks/get_tasks.php`, `POST tasks.php` (`create`/`update`/`toggle`/`delete`), `POST tasks/breakdown.php` |
| `habitService` | `GET habits.php`, `POST habits.php` (`create`/`toggle`/`delete`), `GET/POST streaks.php` |
| `focusService` | `GET/POST log_session.php`, `GET focus/get_sessions.php`, `GET/POST distractions.php` |
| `insightsService` | `GET insights/get_insights.php` |
| `grootService` | `POST ask_groot.php` (45s timeout, `AbortSignal` cancellation) |
| `profileService` | `GET get_profile.php`, `POST update_profile.php` (JSON or multipart `avatar`), `POST profile/setup_profile.php`, `POST profile/update_avatar.php`, `GET preferences/get_preferences.php`, `POST save_preferences.php`, `POST update_preferences.php`, `GET workspace/get_workspace.php`, `POST workspace/update_settings.php`, `POST reset_stats.php` |

---

## 7. Database Integration Overview

The web application connects indirectly through `flow_backend` (PDO MySQL) to the existing `flow` database (`users`, `user_preferences`, `tasks`, `habits`, `habit_logs`, `focus_sessions`, `distraction_logs`). No database credentials exist in the frontend.

---

## 8. AI, SLM, and RAG Integration Details

- **Small Language Model**: `c:\xampp\htdocs\flow_backend\groot_ai\server.py` runs FastAPI on `http://127.0.0.1:8000` serving `Qwen/Qwen2.5-0.5B-Instruct` (with optional PEFT LoRA adapter `groot_model`), deterministic intent extraction, and a server-side Gemini fallback (`GEMINI_API_KEY` stored only on the server).
- **Context Grounding (No Vector/Embedding RAG Pipeline)**: Inspection of `flow_backend` and `groot_ai` confirmed there is **no** vector store or embedding-based RAG pipeline. Instead, `ask_groot.php` injects live MySQL user productivity metrics (today/week focus minutes, task counts, habit streaks) alongside the system architecture prompt in `server.py`.
- **Web AI Integration**: `GrootAiPage` reuses `POST ask_groot.php` (supporting multi-turn `history`, markdown-like formatting, Stop via `AbortController`, Retry, chat persistence, transcript export, and structured action execution), while `TasksSection` reuses `POST tasks/breakdown.php`.

---

## 9. Installation and Execution Instructions

### Prerequisites
- **XAMPP** with **Apache** and **MySQL** running (`flow` database populated, `c:\xampp\htdocs\flow_backend` active).
- **Python FastAPI Groot AI** running on `http://127.0.0.1:8000` (`c:\xampp\htdocs\flow_backend\groot_ai\server.py`).
- **Node.js & npm** installed.

### Running FocusFlow Web
```powershell
cd c:\Users\Admin\Desktop\FocusFlow_Web
npm.cmd install
npm.cmd run dev
```
Open **`http://localhost:5173/`** (or **`http://127.0.0.1:5173/`**) in your browser.

---

## 10. Environment Variable Configuration

Configured in `.env` (and `.env.example`):

```env
VITE_APP_NAME=FocusFlow
VITE_API_BASE_URL=/api
VITE_BACKEND_TARGET=http://localhost/flow_backend
```

- `VITE_API_BASE_URL`: Base path used by Axios (`'/api'` in dev via Vite proxy; can point to a production backend URL).
- `VITE_BACKEND_TARGET`: Target PHP backend URL used by Vite's dev proxy for `/api` and `/flow_backend/uploads`.

---

## 11. Production Deployment Instructions

1. Build the optimized production bundle:
   ```powershell
   npm.cmd run build
   ```
   Outputs static assets into `dist/` with route-based code splitting.
2. Deploy `dist/` behind Nginx, Apache, or a static host:
   - Configure SPA fallback (`try_files $uri /index.html` or Apache `FallbackResource /index.html`).
   - Either proxy `/api/*` and `/flow_backend/uploads/*` to your PHP backend, or set `VITE_API_BASE_URL` to your deployed `flow_backend` HTTPS URL at build time.

---

## 12. Testing and Verification Report

All checks below were executed and observed directly:
- **Production Build (`tsc -b && vite build`)**: Passed (`0` TypeScript errors, `0` chunk-size warnings, main JS bundle `384.34 kB` / `123.43 kB` gzip).
- **Linter (`oxlint`)**: Passed (`0` warnings, `0` errors across `86` files).
- **Authentication & Role Guards**: Verified end-to-end against MySQL (`register.php` -> `save_preferences.php` -> `login.php` -> `auth/reset_password.php` -> `login.php`), plus unauthenticated redirects to `/welcome` in headless Chrome.
- **Cross-Platform Sync (Web ↔ Android Endpoints)**: Verified creating tasks/habits via Web `/api/*` and reading via `http://localhost/flow_backend/*`, updating tasks/logging sessions via Android endpoints and rendering in live headless Chrome (`/activities/tasks`, `/dashboard`), multipart avatar upload (`update_profile.php`), and AI endpoints (`ask_groot.php`, `tasks/breakdown.php`). Temporary test data was cleaned up after verification.
- **Responsive Viewports**: Verified zero horizontal overflow (`scrollWidth <= innerWidth`) across Desktop (`1440px`), Tablet (`768px`), and Mobile (`375px`) on core pages.

---

## 13. Known Limitations

1. **Native App Blocking**: Browsers cannot block external OS/desktop applications like Android's `AccessibilityService`. Web **Strict Focus Mode** monitors browser tab switches (`visibilitychange`) and prompts to log distractions.
2. **Background Alarm / FCM Scheduling**: Android's `AlarmManager` / Firebase Cloud Messaging background notifications are replaced by the browser `Notification` API while the web app is open.
3. **Android Emulator Verification**: No Android device/emulator was attached (`adb` unavailable during verification), so Android-side verification used direct HTTP calls to the exact `FlowApiService` / `AuthApiService` endpoints on `http://localhost/flow_backend/`.
