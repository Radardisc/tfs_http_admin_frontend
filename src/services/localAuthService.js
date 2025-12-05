// src/services/localAuthService.js
import { config } from '../configLoader';

// In-memory token storage
let inMemoryToken = null;
let inMemoryUser = null;

// Init function for consistency with keycloak service
export const init = () => {
  // Nothing special to initialize for local storage
  return Promise.resolve(isAuthenticated());
};

export const getToken = () => {
  // First try in-memory token
  if (inMemoryToken) {
    return inMemoryToken;
  }
  
  // Then try localStorage as fallback 
  // (useful for page refreshes in development)
  const storedToken = localStorage.getItem('auth_token');
  
  if (storedToken) {
    // Restore to memory
    inMemoryToken = storedToken;
    return storedToken;
  }
  
  return null;
};

export const setToken = (token, user) => {
  inMemoryToken = token;
  inMemoryUser = user;
  
  // Also store in localStorage for persistence
  localStorage.setItem('auth_token', token);
  if (user) {
    localStorage.setItem('user_info', JSON.stringify(user));
  }
};

export const clearToken = () => {
  inMemoryToken = null;
  inMemoryUser = null;
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user_info');
};

export const getUser = () => {
  if (inMemoryUser) {
    return inMemoryUser;
  }
  
  // Try to get from localStorage as fallback
  const storedUser = localStorage.getItem('user_info');
  if (storedUser) {
    try {
      const user = JSON.parse(storedUser);
      inMemoryUser = user;
      return user;
    } catch (error) {
      console.error('Error parsing user info from localStorage:', error);
      return null;
    }
  }
  
  return null;
};

export const isAuthenticated = () => {
  return getToken() !== null;
};

// For development mode, don't redirect externally
// Instead, this should trigger the login screen to show
export const redirectToLogin = () => {
  // Clear any existing invalid tokens
  clearToken();
  
  // In development mode, we don't redirect externally
  // The AuthGuard will detect !isAuthenticated() and show LoginScreen
  console.log('Development mode: showing login screen instead of redirecting');
  
  // You could also dispatch a custom event if needed
  window.dispatchEvent(new CustomEvent('auth:login-required'));
};

export const logout = () => {
  clearToken();
  // Don't redirect, let the AuthGuard handle showing login screen
  window.dispatchEvent(new CustomEvent('auth:logout'));
};

// Development-specific login function for the LoginScreen to use
export const performDevLogin = (username = 'mockuser', password = 'mockpass') => {
  // Simulate a login process
  return new Promise((resolve) => {
    setTimeout(() => {
      // Create mock JWT-like token
      const mockToken = btoa(JSON.stringify({
        sub: '1234567890',
        name: username,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
        roles: ['user', 'admin']
      }));
      
      const mockUser = {
        name: username,
        username: username,
        roles: ['user', 'admin']
      };
      
      setToken(mockToken, mockUser);
      resolve(true);
    }, 500); // Simulate network delay
  });
};