import { useState } from 'react';
import { validateLoginForm, hasErrors } from '../validation/authSchemas';
import authApi from '../../../services/authApi';
import { useAuth } from '../../../contexts/AuthContext';

export function useLogin({ onSuccess } = {}) {
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const { login } = useAuth();

  const handleChange = (field) => (e) => {
    setValues(prev => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const handleBlur = (field) => () => {
    const fieldErrors = validateLoginForm(values);
    if (fieldErrors[field]) setErrors(prev => ({ ...prev, [field]: fieldErrors[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const fieldErrors = validateLoginForm(values);
    setErrors(fieldErrors);
    if (hasErrors(fieldErrors)) return;

    setLoading(true);
    try {
      console.log('🔐 Starting login with email:', values.email);
      
      // Call the real API
      const response = await authApi.login(values);
      
      console.log('   Login response received:', response);
      console.log('   - User:', response.user);
      console.log('   - Token:', response.token ? response.token.substring(0, 20) + '...' : 'MISSING');
      
      // Save user and token to context and localStorage
      console.log('💾 Calling login() with user and token...');
      login(response.user, response.token);
      
      console.log('   Token stored in localStorage:', localStorage.getItem('token') ? 'YES' : 'NO');
      console.log('   User stored in localStorage:', localStorage.getItem('user') ? 'YES' : 'NO');
      
      // Call success callback
      console.log('🎯 Calling onSuccess callback...');
      onSuccess?.(response);
    } catch (err) {
      console.error('     Login error:', err);
      setServerError(err?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return { values, errors, loading, serverError, handleChange, handleBlur, handleSubmit };
}
