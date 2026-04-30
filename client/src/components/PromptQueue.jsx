import styles from "./PromptQueue.module.css";

const STATUS_LABELS = {
  pending: "Pending",
  processing: "Processing...",
  done: "Done",
};

export default function PromptQueue({ queue, onProcess }) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.headerIcon}>📋</span> Prompt Queue
        <span className={styles.count}>
          {queue.filter((p) => p.status === "pending").length} pending
        </span>
      </div>

      <div className={styles.list}>
        {queue.length === 0 && (
          <div className={styles.empty}>Queue is empty</div>
        )}

        {queue.map((prompt) => (
          <div
            key={prompt.id}
            className={`${styles.item} ${styles[prompt.status]}`}
          >
            <div className={styles.itemHeader}>
              <span
                className={styles.author}
                style={{ color: prompt.authorColor }}
              >
                {prompt.author}
              </span>
              <span className={styles.status}>
                {STATUS_LABELS[prompt.status]}
              </span>
            </div>
            <div className={styles.content}>{prompt.content}</div>
            {prompt.status === "pending" && (
              <button
                className={styles.processBtn}
                onClick={() => onProcess(prompt.id)}
              >
                ▶ Process
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
