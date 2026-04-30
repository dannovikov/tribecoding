# tribecoding

Vibecoding, together.

Real-time collaborative vibecoding sessions — multiple people coding together with an AI agent.

## Architecture

- **`server/`** — Node.js + Express + Socket.io WebSocket server
- **`client/`** — React (Vite) SPA with Socket.io client
- **Dockerfile** — Multi-stage build, serves on port 8080

## Development

```bash
# Install
cd server && npm install && cd ../client && npm install && cd ..

# Run (two terminals)
cd server && npm run dev
cd client && npm run dev
```

## Key Design Decisions

- **Independent viewports**: Real-time sync broadcasts content changes (messages, files) but NOT scroll position. Each client manages its own view state.
- **Auto-scroll**: New content auto-scrolls only if user is already at the bottom; otherwise shows a "new messages" indicator.
- **Prompt queue**: Users submit prompts to a shared queue to avoid talking over each other.
- **Session rooms**: Socket.io rooms for multi-session isolation.
