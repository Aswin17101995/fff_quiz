# Fastest Finger First — Multilingual Real-Time Quiz Game

Fastest Finger First is a real-time multiplayer quiz game where up to **100 players** compete in **English, Tamil (`தமிழ்`), and Hindi (`हिन्दी`)** on the same server-synchronized timer.

## Runtime Architecture

Built on **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS v4**, **PostgreSQL (Cloud SQL + Drizzle ORM)**, **Firebase Authentication**, **Server-Sent Events (SSE) + REST**, and **server-side Gemini multimodal OCR fallback** for garbled or scanned Tamil/Hindi PDFs.

### Core Modules
- `app/page.tsx` — Home / join-by-code & featured trilingual quizzes
- `app/play/[code]/page.tsx` — Mobile-first player view with large touch targets, keyboard shortcuts (`1–4`), timer ring, sound cues, rank transitions, and confetti podium
- `app/host/page.tsx` — Host Studio with PDF import (English, Tamil, Hindi), OCR fallback detection, Recharts summary charts, side-by-side PDF preview, editable review cards, approval gate, and quiz library
- `app/host/[code]/page.tsx` — Big-screen projector host view with QR code, live player roster, missing translation warnings, option distribution bars, and podium
- `app/leaderboard/page.tsx` — Global ranked leaderboard (`All-time`, `Weekly`, `Daily`) backed by PostgreSQL
- `app/avatar/page.tsx` — Original avatar gallery and custom builder (face, colour, accessory)
- `src/db/schema.ts` — Drizzle PostgreSQL schema (`users`, `quizzes`, `questions`, `game_rooms`, `ranked_attempts`)
- `src/lib/room-engine.ts` — Server-authoritative game loop, timers, scoring, reconnect state, and SSE event hub
- `src/lib/pdf-parser.ts` — Multilingual PDF parser, garbled Indic script detector, cross-language matcher, and chart summary generator
- `src/lib/i18n.ts` — Full UI dictionary for English, Tamil, and Hindi
- `src/lib/profanity.ts` — Multilingual nickname validator and profanity filter
- `src/lib/session.ts` — HMAC-SHA256 signed `HttpOnly; Secure; SameSite=None; Partitioned` session cookies + CSRF validation

## Scoring & Latency Handling
- Every question is emitted with `phaseStartedAtMs` and `phaseEndsAtMs` from the server clock.
- Clients compute `serverOffsetMs` from SSE `state` and 15-second `heartbeat` frames so countdown rings stay aligned across devices.
- Answers are timestamped strictly upon server receipt (`receivedAtMs`). A small 300ms network grace window handles in-flight delivery at the buzzer; late and duplicate answers are rejected.
- **Correct answer:** `500` base points + up to `500` speed bonus (`round(500 * (1 - elapsedMs / timeLimitMs))`).
- **Wrong or unanswered:** `0` points.
- The correct answer is **never** transmitted to players before the `reveal` phase.

## API & SSE Contract

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/rooms` | Active room summaries |
| `POST` | `/api/rooms` | Host creates a live room (auth required) |
| `GET` | `/api/rooms/[code]/events` | SSE stream (`state`, `heartbeat`, `answer_progress`, `kicked`) |
| `POST` | `/api/rooms/[code]/join` | Join/rejoin room, validates nickname, issues HttpOnly cookie |
| `POST` | `/api/rooms/[code]/answer` | Submit answer (`optionIndex: 0..3`) |
| `POST` | `/api/rooms/[code]/control` | Host actions (`start`, `lock`, `reveal`, `standings`, `next`, `podium`, `kick`, `end`) |
| `POST` | `/api/rooms/[code]/profile` | Change language or avatar inside the lobby |
| `GET / POST` | `/api/quizzes` | List public/host quizzes or save approved quiz |
| `POST` | `/api/quizzes/import-pdf` | Upload EN/TA/HI PDFs (max 10 MB each), parse + OCR fallback |
| `GET` | `/api/leaderboard?window=all\|weekly\|daily` | Top 100 + caller's own global rank |
| `GET / PATCH` | `/api/user/profile` | Sync user avatar & preferred language |
| `GET` | `/api/qr?text=...` | SVG QR code generator for room join URLs |
| `GET` | `/api/samples/[lang]` | Download sample PDF or `?format=txt` UTF-8 template |

## Tests
```bash
node --experimental-strip-types tests/pdf-parser-and-scoring.test.mjs
ROOM_CODE=K7M2P9 node tests/load-test-100.mjs
```

## Scaling Notes
For multi-instance production deployment behind a load balancer, replace the in-memory `Map<string, LiveRoom>` pub/sub listener set in `src/lib/room-engine.ts` with a Redis pub/sub adapter (`ioredis` channels `room:<code>`) while keeping PostgreSQL as the system of record for users, quizzes, rooms, and `ranked_attempts`.
# fff_quiz
# fff_quiz
