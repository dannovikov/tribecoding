import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../hooks/useSocket";
import styles from "./Home.module.css";

export default function Home() {
  const navigate = useNavigate();
  const { emit, connected } = useSocket();
  const [userName, setUserName] = useState("");
  const [sessionName, setSessionName] = useState("");
  const [joinId, setJoinId] = useState("");
  const [error, setError] = useState("");

  // Extract session ID from URL if pasted as invite link
  const parseSessionId = (input) => {
    const match = input.match(/\/session\/([A-Za-z0-9_-]+)/);
    return match ? match[1] : input.trim();
  };

  const handleCreate = async () => {
    if (!userName.trim()) {
      setError("Enter your name first");
      return;
    }
    const res = await emit("session:create", {
      sessionName: sessionName.trim() || undefined,
      userName: userName.trim(),
    });
    if (res?.ok) {
      localStorage.setItem("tribecoding:userName", userName.trim());
      navigate(`/session/${res.session.id}`);
    } else {
      setError(res?.error || "Failed to create session");
    }
  };

  const handleJoin = async () => {
    if (!userName.trim()) {
      setError("Enter your name first");
      return;
    }
    const sid = parseSessionId(joinId);
    if (!sid) {
      setError("Enter a session ID or invite link");
      return;
    }
    const res = await emit("session:join", {
      sessionId: sid,
      userName: userName.trim(),
    });
    if (res?.ok) {
      localStorage.setItem("tribecoding:userName", userName.trim());
      navigate(`/session/${res.session.id}`);
    } else {
      setError(res?.error || "Session not found");
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>⚡</span>
          <h1 className={styles.title}>tribecoding</h1>
        </div>
        <p className={styles.tagline}>Vibecoding, together.</p>

        <div className={styles.status}>
          <span
            className={`${styles.dot} ${connected ? styles.dotOn : styles.dotOff}`}
          />
          {connected ? "Connected" : "Connecting..."}
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.field}>
          <label>Your name</label>
          <input
            type="text"
            value={userName}
            onChange={(e) => {
              setUserName(e.target.value);
              setError("");
            }}
            placeholder="Enter your name"
            maxLength={30}
          />
        </div>

        <div className={styles.divider}>
          <span>Create a session</span>
        </div>

        <div className={styles.field}>
          <label>Session name (optional)</label>
          <input
            type="text"
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
            placeholder="My coding session"
            maxLength={60}
          />
        </div>
        <button
          className={styles.btnPrimary}
          onClick={handleCreate}
          disabled={!connected}
        >
          Create Session
        </button>

        <div className={styles.divider}>
          <span>Or join one</span>
        </div>

        <div className={styles.field}>
          <label>Session ID or invite link</label>
          <input
            type="text"
            value={joinId}
            onChange={(e) => {
              setJoinId(e.target.value);
              setError("");
            }}
            placeholder="Paste session ID or link"
          />
        </div>
        <button
          className={styles.btnSecondary}
          onClick={handleJoin}
          disabled={!connected}
        >
          Join Session
        </button>
      </div>
    </div>
  );
}
