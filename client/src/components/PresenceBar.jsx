import styles from "./PresenceBar.module.css";

export default function PresenceBar({ users }) {
  return (
    <div className={styles.wrapper}>
      {users.map((user) => (
        <div
          key={user.socketId}
          className={styles.avatar}
          style={{ background: user.color }}
          title={user.name}
        >
          {user.name.charAt(0).toUpperCase()}
        </div>
      ))}
      <span className={styles.count}>
        {users.length} online
      </span>
    </div>
  );
}
