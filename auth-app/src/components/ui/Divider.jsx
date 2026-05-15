import styles from './Divider.module.css';

export default function Divider({ label = 'or' }) {
  return (
    <div className={styles.divider}>
      <span className={styles.line} />
      <span className={styles.label}>{label}</span>
      <span className={styles.line} />
    </div>
  );
}
