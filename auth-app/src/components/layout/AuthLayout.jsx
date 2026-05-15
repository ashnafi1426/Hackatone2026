import styles from './AuthLayout.module.css';

export default function AuthLayout({ children }) {
  return (
    <div className={styles.shell}>
      <main className={styles.container}>
        {children}
      </main>
    </div>
  );
}
