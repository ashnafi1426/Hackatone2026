/**
 * API Configuration and Base Fetch Wrapper
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

/**
 * Base fetch wrapper with error handling
 */
async function apiFetch(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  
  // Get token from localStorage
  const token = localStorage.getItem('token');
  
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };
  
  // Add authorization token if available
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, config);
    
    // Check if response is JSON
    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    
    if (!response.ok) {
      if (isJson) {
        const errorData = await response.json();
        // Include validation errors in the error message
        let errorMessage = errorData.error || errorData.message || `HTTP error! status: ${response.status}`;
        
        // Add helpful context for 401 errors
        if (response.status === 401) {
          errorMessage = `${errorMessage}\n\nMake sure:\n1. Your credentials are correct\n2. The database has been seeded (run: php artisan db:seed)\n3. The backend is running`;
        }
        
        if (errorData.errors) {
          const errorDetails = Object.entries(errorData.errors)
            .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
            .join('\n');
          errorMessage = `${errorMessage}\n\nValidation errors:\n${errorDetails}`;
        }
        throw new Error(errorMessage);
      } else {
        // Server returned HTML or non-JSON (like 500 error page)
        throw new Error(`Server error (${response.status}). Please check if the backend is running on ${API_URL.replace('/api', '')}`);
      }
    }
    
    return isJson ? await response.json() : null;
  } catch (error) {
    // Network error or fetch failed
    if (error.message.includes('fetch')) {
      throw new Error(`Cannot connect to server at ${API_URL}. Please check if backend is running.`);
    }
    throw error;
  }
}

export default apiFetch;
