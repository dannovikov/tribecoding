import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSocket } from "../hooks/useSocket";
import ConversationPanel from "../components/ConversationPanel";
import FileViewer from "../components/FileViewer";
import PromptInput from "../components/PromptInput";
import PromptQueue from "../components/PromptQueue";
import PresenceBar from "../components/PresenceBar";
import styles from "./Session.module.css";

export default function Session() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { emit, on, connected } = useSocket();

  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [files, setFiles] = useState({});
  const [promptQueue, setPromptQueue] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");

  // Join the session when connected
  useEffect(() => {
    if (!connected || joined) return;

    const userName =
      localStorage.getItem("tribecoding:userName") || "Anonymous";

    emit("session:join", { sessionId, userName }).then((res) => {
      if (res?.ok) {
        setSession(res.session);
        setMessages(res.session.messages || []);
        setFiles(res.session.files || {});
        setPromptQueue(res.session.promptQueue || []);
        setUsers(res.session.users || []);
        setJoined(true);

        // Set first file as active if any
        const fileKeys = Object.keys(res.session.files || {});
        if (fileKeys.length > 0) setActiveFile(fileKeys[0]);
      } else {
        setError(res?.error || "Failed to join session");
      }
    });
  }, [connected, joined, sessionId, emit]);

  // Listen for real-time events
  useEffect(() => {
    if (!joined) return;

    const unsubs = [
      on("message:new", (msg) => {
        setMessages((prev) => [...prev, msg]);
      }),
      on("file:changed", ({ filepath, content }) => {
        setFiles((prev) => ({ ...prev, [filepath]: content }));
      }),
      on("prompt:new", (prompt) => {
        setPromptQueue((prev) => [...prev, prompt]);
      }),
      on("prompt:update", (updated) => {
        setPromptQueue((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p))
        );
      }),
      on("presence:update", ({ users: newUsers }) => {
        setUsers(newUsers);
      }),
    ];

    return () => unsubs.forEach((unsub) => unsub?.());
  }, [joined, on]);

  const handleSubmitPrompt = useCallback(
    (content) => {
      emit("prompt:submit", { content });
    },
    [emit]
  );

  const handleProcessPrompt = useCallback(
    (promptId) => {
      emit("prompt:process", { promptId });
    },
    [emit]
  );

  const inviteLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/session/${sessionId}`
      : "";

  const copyInvite = () => {
    navigator.clipboard.writeText(inviteLink).catch(() => {});
  };

  if (error) {
    return (
      <div className={styles.errorPage}>
        <h2>Couldn't join session</h2>
        <p>{error}</p>
        <button onClick={() => navigate("/")}>Back to home</button>
      </div>
    );
  }

  if (!joined) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        Joining session...
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      {/* Top bar */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.headerLogo}>⚡</span>
          <span className={styles.headerTitle}>
            {session?.name || "Session"}
          </span>
          <button className={styles.inviteBtn} onClick={copyInvite}>
            Copy invite link
          </button>
        </div>
        <PresenceBar users={users} />
      </header>

      {/* Main content */}
      <div className={styles.main}>
        {/* Left: Conversation */}
        <div className={styles.conversationCol}>
          <ConversationPanel messages={messages} />
          <PromptInput onSubmit={handleSubmitPrompt} />
        </div>

        {/* Right: Files + Queue */}
        <div className={styles.sideCol}>
          <div className={styles.fileSection}>
            <FileViewer
              files={files}
              activeFile={activeFile}
              onSelectFile={setActiveFile}
            />
          </div>
          <div className={styles.queueSection}>
            <PromptQueue
              queue={promptQueue}
              onProcess={handleProcessPrompt}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
