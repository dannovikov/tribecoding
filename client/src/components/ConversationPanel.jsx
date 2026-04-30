import { useRef, useEffect, useState, useCallback } from "react";
import styles from "./ConversationPanel.module.css";

export default function ConversationPanel({ messages }) {
  const containerRef = useRef(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  // Check if user is scrolled to bottom
  const checkAtBottom = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const threshold = 60;
    const atBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
    setIsAtBottom(atBottom);
    if (atBottom) setUnreadCount(0);
  }, []);

  // Auto-scroll only if user is at bottom
  useEffect(() => {
    if (isAtBottom) {
      const el = containerRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    } else if (messages.length > 0) {
      setUnreadCount((c) => c + 1);
    }
  }, [messages, isAtBottom]);

  const scrollToBottom = () => {
    const el = containerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
      setIsAtBottom(true);
      setUnreadCount(0);
    }
  };

  const renderContent = (content) => {
    // Simple code block rendering
    const parts = content.split(/(```[\s\S]*?```)/g);
    return parts.map((part, i) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const lines = part.slice(3, -3);
        const firstNewline = lines.indexOf("\n");
        const code = firstNewline >= 0 ? lines.slice(firstNewline + 1) : lines;
        return (
          <pre key={i} className={styles.codeBlock}>
            <code>{code}</code>
          </pre>
        );
      }
      // Inline code
      const inlineParts = part.split(/(`[^`]+`)/g);
      return (
        <span key={i}>
          {inlineParts.map((ip, j) => {
            if (ip.startsWith("`") && ip.endsWith("`")) {
              return (
                <code key={j} className={styles.inlineCode}>
                  {ip.slice(1, -1)}
                </code>
              );
            }
            return ip;
          })}
        </span>
      );
    });
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.headerIcon}>💬</span> Conversation
        <span className={styles.count}>{messages.length} messages</span>
      </div>

      <div
        ref={containerRef}
        className={styles.messages}
        onScroll={checkAtBottom}
      >
        {messages.length === 0 && (
          <div className={styles.empty}>
            <p>No messages yet.</p>
            <p className={styles.emptyHint}>
              Submit a prompt to start the conversation.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`${styles.message} ${msg.role === "assistant" ? styles.assistant : styles.user}`}
          >
            <div className={styles.msgHeader}>
              <span
                className={styles.author}
                style={{ color: msg.authorColor }}
              >
                {msg.author}
              </span>
              <span className={styles.time}>
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className={styles.msgContent}>
              {renderContent(msg.content)}
            </div>
          </div>
        ))}
      </div>

      {!isAtBottom && unreadCount > 0 && (
        <button className={styles.newMessages} onClick={scrollToBottom}>
          ↓ {unreadCount} new message{unreadCount > 1 ? "s" : ""}
        </button>
      )}
    </div>
  );
}
