// src/services/authService.js
import { config } from '../configLoader';
import * as localAuthService from './localAuthService';
import * as keycloakAuthService from './keycloakAuthService';

// Dynamically get the auth service based on current config
function getAuthService() {
  if (!config) {
    console.warn('Config not loaded yet, defaulting to local auth');
    return localAuthService;
  }

  return config.authProvider === 'keycloak'
    ? keycloakAuthService
    : localAuthService;
}

// Initialize the auth service
export const init = () => {
  return getAuthService().init();
};

// Export the methods from the selected auth service
export const getToken = () => getAuthService().getToken();
export const setToken = (token, user) => getAuthService().setToken(token, user);
export const clearToken = () => getAuthService().clearToken();
export const getUser = () => getAuthService().getUser();
export const isAuthenticated = () => getAuthService().isAuthenticated();
export const redirectToLogin = () => getAuthService().redirectToLogin();
export const logout = () => getAuthService().logout();
export const updateToken = (minValidity) => {
  const service = getAuthService();
  return service.updateToken ? service.updateToken(minValidity) : Promise.resolve(false);
};

// Export the auth instance for direct access if needed
export const getAuthInstance = () => {
  const service = getAuthService();
  return service.getAuthInstance ? service.getAuthInstance() : null;
};

// Export the service as default for convenience
export default {
  init,
  getToken,
  setToken,
  clearToken,
  getUser,
  isAuthenticated,
  redirectToLogin,
  logout,
  updateToken,
  getAuthInstance
};