import { useState } from 'react';
import { validateSignupForm, hasErrors } from '../validation/authSchemas';
import authApi from '../../../services/authApi';
import { useAuth } from '../../../contexts/AuthContext';

/**
 * useSignup — handles sign-up form state, validation, and submission
 */
export function useSignup({ onSuccess } = {}) {
  const [values, setValues] = useState({
    firstName: '',
    lastName:  '',
    email:     '',
    password:  '',
  });
  const [errors, setErrors]       = useState({});
  const [loading, setLoading]     = useState(false);
  const [serverError, setServerError] = useState('');
  const { login } = useAuth();

  const handleChange = (field) => (e) => {
    setValues(prev => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const handleBlur = (field) => () => {
    const fieldErrors = validateSignupForm(values);
    if (fieldErrors[field]) setErrors(prev => ({ ...prev, [field]: fieldErrors[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const fieldErrors = validateSignupForm(values);
    setErrors(fieldErrors);
    if (hasErrors(fieldErrors)) return;

    setLoading(true);
    try {
      // Call the real API
      const response = await authApi.signup(values);
      
      // Save user and token to context and localStorage
      login(response.user, response.token);
      
      // Call success callback
      onSuccess?.(response);
    } catch (err) {
      setServerError(err?.message || 'Sign up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return { values, errors, loading, serverError, handleChange, handleBlur, handleSubmit };
}
