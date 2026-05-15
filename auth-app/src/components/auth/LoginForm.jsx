import { useNavigate } from 'react-router-dom';
import { useLogin } from '../../features/auth/hooks/useLogin';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Divider from '../ui/Divider';
import SocialLogin from './SocialLogin';
import styles from './LoginForm.module.css';

export default function LoginForm() {
  const navigate = useNavigate();
  const { values, errors, loading, serverError, handleChange, handleBlur, handleSubmit } =
    useLogin({ 
      onSuccess: () => {
        // Navigate to dashboard after successful login
        navigate('/dashboard');
      }
    });

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.header}>
        <h2 className={styles.title}>Welcome back!</h2>
        <p className={styles.sub}>
          Great to see you again. Let's get you signed in.
        </p>
      </div>

      {serverError && (
        <div className={styles.serverError}>{serverError}</div>
      )}

      <div className={styles.fields}>
        <Input
          id="login-email"
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={handleChange('email')}
          onBlur={handleBlur('email')}
          error={errors.email}
          autoComplete="email"
        />
        <Input
          id="login-password"
          label="Password"
          type="password"
          placeholder="••••••••"
          value={values.password}
          onChange={handleChange('password')}
          onBlur={handleBlur('password')}
          error={errors.password}
          autoComplete="current-password"
        />
      </div>

      <div className={styles.forgotRow}>
        <a href="/forgot-password" className={styles.forgotLink}>
          Forgot password?
        </a>
      </div>

      <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
        {loading ? 'Signing you in...' : 'Sign in to your account'}
      </Button>

      <Divider label="or continue with" />

      <SocialLogin onGoogleClick={() => alert('Google login')} />

      <p className={styles.terms}>
        By signing in you agree to our{' '}
        <a href="/terms" className={styles.termsLink}>Terms</a> &amp;{' '}
        <a href="/privacy" className={styles.termsLink}>Privacy Policy</a>
      </p>
    </form>
  );
}
