import styles from './AuthTabs.module.css';

export default function AuthTabs({ active, onChange }) {
  return (
    <div className={styles.tabs} role="tablist">
      <button
        role="tab"
        aria-selected={active === 'login'}
        className={[styles.tab, active === 'login' ? styles.active : ''].join(' ')}
        onClick={() => onChange('login')}
      >
        Sign in
      </button>
      <button
        role="tab"
        aria-selected={active === 'signup'}
        className={[styles.tab, active === 'signup' ? styles.active : ''].join(' ')}
        onClick={() => onChange('signup')}
      >
        Sign up
      </button>
    </div>
  );
}
