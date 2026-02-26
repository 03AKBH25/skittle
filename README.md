# 🎨 Skittle — Real-Time Multiplayer Drawing & Guessing Game

A production-ready, Skribbl-like game built with Next.js 14, Node.js, Socket.IO, and Redis.

![Game Preview](./preview.png)

## ✨ Features

- 🎮 **Real-time multiplayer** — up to 8 players per room
- 🖌️ **Smooth drawing canvas** — with brush sizes, colors, eraser, undo/redo
- 💬 **Real-time chat & guessing** — with close-guess detection
- 🏆 **Score system** — faster guesses = more points (500→100 decay)
- 🔄 **Round-based gameplay** — word selection, hints, automatic transitions
- 🎨 **3 themes** — Playful Light, Dark Neon, Minimal Professional
- 👑 **Host controls** — kick players, configure rounds & timing
- ⚡ **Server-authoritative** — timers and validation handled server-side

---

## 🚀 Quick Start (Development)

### Prerequisites
- Node.js 18+
- npm 9+

### Install
```bash
cd skittle
npm install
```

### Start Backend
```bash
cd apps/server
npm run dev
# Server starts on http://localhost:4000
```

### Start Frontend
```bash
cd apps/web
npm run dev
# App opens on http://localhost:3000
```

### Or run both together from root:
```bash
npm run dev
```

---

## 🎮 How to Play

1. **Create a Room** — enter your name, pick settings (rounds, time)
2. **Share the Code** — friends join with the 6-character room code
3. **Start the Game** — host clicks Start when ≥2 players are ready
4. **Draw & Guess** — drawer picks a word and draws; others type guesses in chat
5. **Score Points** — faster correct guesses = more points
6. **Win** — highest score after all rounds wins the trophy

---

## 🏗️ Project Structure

```
skittle/
├── apps/
│   ├── web/          # Next.js 14 frontend (TypeScript + Tailwind)
│   └── server/       # Node.js + Express + Socket.IO backend
├── packages/
│   └── shared/       # Shared TypeScript types
├── docker-compose.yml
└── README.md
```

---

## 🎨 Themes

Switch themes via the header switcher. Saved to localStorage.

| Theme | Description |
|-------|-------------|
| 🎨 Playful | Soft pastels, indigo/purple gradients, bubbly feel |
| ⚡ Neon | Dark charcoal, cyan/pink glow, cyber aesthetic |
| 🎯 Clean | Neutral greys, calm blue, minimal & professional |

---

## 🔌 Socket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `room:create` | C→S | Create a new room |
| `room:join` | C→S | Join by code |
| `room:state` | S→C | Full room state update |
| `game:start` | C→S | Host starts game |
| `game:word-options` | S→C | 3 word choices for drawer |
| `game:word-chosen` | C→S | Drawer picks a word |
| `game:draw-stroke` | C↔S | Canvas stroke data |
| `game:clear` | C→S | Clear canvas |
| `chat:send` | C→S | Send chat/guess |
| `chat:message` | S→C | Broadcast message |

---

## 🚢 Deployment

### Vercel (Frontend)
```bash
cd apps/web
npx vercel --prod
```

### Railway (Backend)
1. Connect `apps/server` directory to Railway
2. Set env vars: `PORT=4000`, `CLIENT_URL=<your-vercel-url>`
3. Railway auto-detects Node.js

### Docker (All-in-one)
```bash
docker-compose up --build
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, TailwindCSS, Framer Motion |
| State | Zustand |
| Canvas | Canvas2D API |
| Backend | Node.js, Express, Socket.IO |
| Real-time | Socket.IO (WebSocket + polling fallback) |
| Shared Types | TypeScript monorepo |
| Containerization | Docker + Docker Compose |

---

## 📝 Environment Variables

### Backend (`apps/server/.env`)
```env
PORT=4000
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

### Frontend (`apps/web/.env.local`)
```env
NEXT_PUBLIC_SERVER_URL=http://localhost:4000
```

---

Made with ❤️ — Skittle v1.0
