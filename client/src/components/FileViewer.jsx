import { useRef } from "react";
import styles from "./FileViewer.module.css";

export default function FileViewer({ files, activeFile, onSelectFile }) {
  const codeRef = useRef(null);
  const fileList = Object.keys(files);

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.headerIcon}>📁</span> Files
        <span className={styles.count}>{fileList.length} files</span>
      </div>

      {fileList.length === 0 ? (
        <div className={styles.empty}>
          <p>No files yet.</p>
          <p className={styles.emptyHint}>
            Files will appear here as the AI writes code.
          </p>
        </div>
      ) : (
        <div className={styles.content}>
          {/* File tabs */}
          <div className={styles.tabs}>
            {fileList.map((filepath) => (
              <button
                key={filepath}
                className={`${styles.tab} ${filepath === activeFile ? styles.tabActive : ""}`}
                onClick={() => onSelectFile(filepath)}
              >
                {filepath.split("/").pop()}
              </button>
            ))}
          </div>

          {/* Code view - independent scroll per client */}
          <div ref={codeRef} className={styles.codeArea}>
            <pre>
              <code>
                {activeFile && files[activeFile]
                  ? files[activeFile]
                  : "// Select a file"}
              </code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
