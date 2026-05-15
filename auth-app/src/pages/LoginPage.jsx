import AuthLayout from '../components/layout/AuthLayout';
import BrandPanel from '../components/auth/BrandPanel';
import AuthCard from '../components/auth/AuthCard';
import LoginForm from '../components/auth/LoginForm';
import styles from './LoginPage.module.css';

/**
 * LoginPage — Login only (no registration)
 * All logic lives in hooks; all UI lives in components.
 */
export default function LoginPage() {
  return (
    <AuthLayout>
      {/* Left — brand panel (hidden on mobile) */}
      <BrandPanel />

      {/* Right — form */}
      <AuthCard>
        <div className={styles.formArea}>
          <LoginForm />
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
