import { useNavigate } from 'react-router-dom';
import { useSignup } from '../../features/auth/hooks/useSignup';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Divider from '../ui/Divider';
import SocialLogin from './SocialLogin';
import styles from './SignupForm.module.css';

export default function SignupForm({ onSwitchToLogin }) {
  const navigate = useNavigate();
  const { values, errors, loading, serverError, handleChange, handleBlur, handleSubmit } =
    useSignup({ 
      onSuccess: () => {
        // Navigate to dashboard after successful signup
        navigate('/dashboard');
      }
    });

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.header}>
        <h2 className={styles.title}>Create account</h2>
        <p className={styles.sub}>
          Already have an account?{' '}
          <button type="button" className={styles.switchLink} onClick={onSwitchToLogin}>
            Sign in
          </button>
        </p>
      </div>

      {serverError && (
        <div className={styles.serverError}>{serverError}</div>
      )}

      <div className={styles.fields}>
        <div className={styles.nameRow}>
          <Input
            id="signup-firstname"
            label="First name"
            type="text"
            placeholder="Jane"
            value={values.firstName}
            onChange={handleChange('firstName')}
            onBlur={handleBlur('firstName')}
            error={errors.firstName}
            autoComplete="given-name"
          />
          <Input
            id="signup-lastname"
            label="Last name"
            type="text"
            placeholder="Doe"
            value={values.lastName}
            onChange={handleChange('lastName')}
            onBlur={handleBlur('lastName')}
            error={errors.lastName}
            autoComplete="family-name"
          />
        </div>
        <Input
          id="signup-email"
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
          id="signup-password"
          label="Password"
          type="password"
          placeholder="Min. 8 characters"
          value={values.password}
          onChange={handleChange('password')}
          onBlur={handleBlur('password')}
          error={errors.password}
          autoComplete="new-password"
        />
      </div>

      <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
        Create account
      </Button>

      <Divider label="or continue with" />

      <SocialLogin onGoogleClick={() => alert('Google signup')} />

      <p className={styles.terms}>
        By signing up you agree to our{' '}
        <a href="/terms" className={styles.termsLink}>Terms of Service</a> &amp;{' '}
        <a href="/privacy" className={styles.termsLink}>Privacy Policy</a>
      </p>
    </form>
  );
}
