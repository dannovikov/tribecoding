import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import { nanoid } from "nanoid";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === "production" ? false : "*",
  },
});

// ── In-memory state ──────────────────────────────────────────────────
const sessions = new Map(); // sessionId → Session

function createSession(name, creatorName) {
  const id = nanoid(10);
  const session = {
    id,
    name: name || `Session ${id}`,
    createdAt: Date.now(),
    messages: [], // { id, role, author, content, timestamp }
    files: {}, // filepath → content
    promptQueue: [], // { id, author, content, timestamp, status }
    users: new Map(), // odId → { name, color, joinedAt }
  };
  sessions.set(id, session);
  return session;
}

function getSessionSnapshot(session) {
  return {
    id: session.id,
    name: session.name,
    createdAt: session.createdAt,
    messages: session.messages,
    files: session.files,
    promptQueue: session.promptQueue,
    users: Array.from(session.users.entries()).map(([socketId, u]) => ({
      socketId,
      ...u,
    })),
  };
}

// ── Presence colors ──────────────────────────────────────────────────
const COLORS = [
  "#8b5cf6",
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
];
let colorIdx = 0;
function nextColor() {
  return COLORS[colorIdx++ % COLORS.length];
}

// ── Socket.io handlers ──────────────────────────────────────────────
io.on("connection", (socket) => {
  let currentSessionId = null;

  // Create a new session
  socket.on("session:create", ({ sessionName, userName }, cb) => {
    const session = createSession(sessionName);
    const color = nextColor();
    session.users.set(socket.id, {
      name: userName || "Anonymous",
      color,
      joinedAt: Date.now(),
    });
    currentSessionId = session.id;
    socket.join(session.id);

    cb?.({ ok: true, session: getSessionSnapshot(session) });
    io.to(session.id).emit("presence:update", {
      users: Array.from(session.users.entries()).map(([sid, u]) => ({
        socketId: sid,
        ...u,
      })),
    });
  });

  // Join existing session
  socket.on("session:join", ({ sessionId, userName }, cb) => {
    const session = sessions.get(sessionId);
    if (!session) {
      cb?.({ ok: false, error: "Session not found" });
      return;
    }
    const color = nextColor();
    session.users.set(socket.id, {
      name: userName || "Anonymous",
      color,
      joinedAt: Date.now(),
    });
    currentSessionId = session.id;
    socket.join(session.id);

    cb?.({ ok: true, session: getSessionSnapshot(session) });
    io.to(session.id).emit("presence:update", {
      users: Array.from(session.users.entries()).map(([sid, u]) => ({
        socketId: sid,
        ...u,
      })),
    });
  });

  // Submit a prompt to the queue
  socket.on("prompt:submit", ({ content }) => {
    const session = sessions.get(currentSessionId);
    if (!session) return;
    const user = session.users.get(socket.id);
    const prompt = {
      id: nanoid(8),
      author: user?.name || "Anonymous",
      authorColor: user?.color || "#888",
      content,
      timestamp: Date.now(),
      status: "pending",
    };
    session.promptQueue.push(prompt);
    io.to(currentSessionId).emit("prompt:new", prompt);
  });

  // Simulate AI processing a prompt (picks next pending)
  socket.on("prompt:process", ({ promptId }) => {
    const session = sessions.get(currentSessionId);
    if (!session) return;

    const prompt = session.promptQueue.find((p) => p.id === promptId);
    if (!prompt || prompt.status !== "pending") return;

    prompt.status = "processing";
    io.to(currentSessionId).emit("prompt:update", prompt);

    // Simulate AI response after a delay
    setTimeout(() => {
      prompt.status = "done";
      io.to(currentSessionId).emit("prompt:update", prompt);

      // Add the user message
      const userMsg = {
        id: nanoid(8),
        role: "user",
        author: prompt.author,
        authorColor: prompt.authorColor,
        content: prompt.content,
        timestamp: prompt.timestamp,
      };
      session.messages.push(userMsg);
      io.to(currentSessionId).emit("message:new", userMsg);

      // Add a simulated AI response
      const aiMsg = {
        id: nanoid(8),
        role: "assistant",
        author: "AI",
        authorColor: "#8b5cf6",
        content: `I'll help with that! Here's what I'd do for: "${prompt.content.slice(0, 80)}..."

\`\`\`javascript
// Example generated code
function solve() {
  console.log("Working on it...");
}
\`\`\`

This is a simulated response. Real AI integration coming soon!`,
        timestamp: Date.now(),
      };
      session.messages.push(aiMsg);
      io.to(currentSessionId).emit("message:new", aiMsg);
    }, 1500);
  });

  // File updates (for code viewer)
  socket.on("file:update", ({ filepath, content }) => {
    const session = sessions.get(currentSessionId);
    if (!session) return;
    session.files[filepath] = content;
    io.to(currentSessionId).emit("file:changed", { filepath, content });
  });

  // Disconnect
  socket.on("disconnect", () => {
    if (!currentSessionId) return;
    const session = sessions.get(currentSessionId);
    if (!session) return;

    session.users.delete(socket.id);
    io.to(currentSessionId).emit("presence:update", {
      users: Array.from(session.users.entries()).map(([sid, u]) => ({
        socketId: sid,
        ...u,
      })),
    });

    // Clean up empty sessions after 5 minutes
    if (session.users.size === 0) {
      setTimeout(() => {
        const s = sessions.get(currentSessionId);
        if (s && s.users.size === 0) {
          sessions.delete(currentSessionId);
        }
      }, 5 * 60 * 1000);
    }
  });
});

// ── Serve static files (production) ─────────────────────────────────
app.use(express.static(path.join(__dirname, "../client/dist")));

// SPA fallback
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "../client/dist/index.html"));
});

// ── Start ────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`tribecoding server listening on :${PORT}`);
});
