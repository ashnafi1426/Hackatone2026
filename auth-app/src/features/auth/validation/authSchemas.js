/**
 * Auth validation schemas
 * Pure JS — swap for Zod/Yup if preferred
 */

export function validateEmail(email) {
  if (!email) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email';
  return null;
}

export function validatePassword(password) {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  return null;
}

export function validateName(name, field = 'Name') {
  if (!name || !name.trim()) return `${field} is required`;
  if (name.trim().length < 2) return `${field} must be at least 2 characters`;
  return null;
}

export function validateLoginForm({ email, password }) {
  return {
    email:    validateEmail(email),
    password: validatePassword(password),
  };
}

export function validateSignupForm({ firstName, lastName, email, password }) {
  return {
    firstName: validateName(firstName, 'First name'),
    lastName:  validateName(lastName,  'Last name'),
    email:     validateEmail(email),
    password:  validatePassword(password),
  };
}

export function hasErrors(errors) {
  return Object.values(errors).some(Boolean);
}
