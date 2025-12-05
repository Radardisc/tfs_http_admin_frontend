// src/services/keycloakAuthService.js - Alternative approach
import Keycloak from 'keycloak-js';

let keycloak = null;
let initialized = false;
let initPromise = null;

// Enhanced init function
export const init = async () => {
  if (initialized && keycloak) {
    return keycloak.authenticated;
  }

  if (initPromise) {
    return initPromise;
  }

  console.log('🚀 Initializing Keycloak...');

  initPromise = new Promise(async (resolve, reject) => {
    try {
      const { config } = await import('../configLoader');
      
      if (!config) {
        throw new Error('Config not loaded');
      }

      // Create Keycloak instance
      keycloak = new Keycloak({
        url: config.keycloakUrl,
        realm: config.realm,
        clientId: config.clientId
      });

      // Enhanced initialization options
      const initOptions = {
        onLoad: 'check-sso', // or 'login-required'
        silentCheckSsoRedirectUri: config.silentCheckSsoRedirectUri,
        checkLoginIframe: false, // Disable iframe checking
        useNonce: false,
        enableLogging: true, // Enable Keycloak logging
        pkceMethod: 'S256' // Add PKCE if supported
      };

      const authenticated = await keycloak.init(initOptions);
      
      console.log('Keycloak init result:', authenticated);
      console.log('Keycloak authenticated property:', keycloak.authenticated);
      
      initialized = true;
      
      if (authenticated) {
        setupTokenRefresh();
      }
      
      resolve(authenticated);

    } catch (error) {
      console.error('Error in Keycloak initialization:', error);
      initialized = false;
      keycloak = null;
      reject(error);
    }
  });

  try {
    const result = await initPromise;
    initPromise = null;
    return result;
  } catch (error) {
    initPromise = null;
    throw error;
  }
};

export const getToken = () => {
  if (!keycloak?.authenticated) {
    return null;
  }
  return keycloak.token;
};

export const setToken = (token, user) => {
  console.warn('setToken is not applicable for Keycloak');
};

export const clearToken = () => {
  logout();
};

export const getUser = () => {
  if (!keycloak?.authenticated || !keycloak.tokenParsed) {
    return null;
  }
  
  return {
    ...keycloak.tokenParsed,
    name: keycloak.tokenParsed.name || keycloak.tokenParsed.preferred_username,
    roles: keycloak.tokenParsed.realm_access?.roles || []
  };
};

export const isAuthenticated = () => {
  return !!(keycloak?.authenticated);
};

export const redirectToLogin = () => {
  if (!keycloak) {
    console.error('Keycloak not initialized, cannot redirect to login');
    // Try to initialize first
    init().then(() => {
      if (keycloak) {
        keycloak.login();
      }
    }).catch(console.error);
    return;
  }
  
  keycloak.login({
    redirectUri: window.location.href
  });
};

export const logout = async () => {
  if (keycloak) {
    initialized = false;

    // Get config to use the configured redirect URI
    const { config } = await import('../configLoader');

    if (!config || !config.redirectUri) {
      console.warn('No redirectUri configured in ui_config.json, using window.location.origin as fallback');
    }

    const redirectUri = config?.redirectUri || window.location.origin;
    console.log('Logging out with redirectUri:', redirectUri);

    // Clear selected node on logout
    const { clearSelectedNode } = await import('../configLoader');
    clearSelectedNode();

    keycloak.logout({
      redirectUri: redirectUri
    });
  }
};

export const updateToken = (minValidity = 5) => {
  if (!keycloak?.authenticated) {
    return Promise.resolve(false);
  }
  
  return keycloak.updateToken(minValidity)
    .then(refreshed => {
      if (refreshed) {
        console.log('Token refreshed');
      }
      return refreshed;
    })
    .catch(error => {
      console.error('Failed to refresh token:', error);
      throw error;
    });
};

export const getAuthInstance = () => {
  return keycloak;
};

function setupTokenRefresh() {
  if (!keycloak) return;
  
  setInterval(() => {
    updateToken(70).catch(error => {
      console.error('Token refresh interval error:', error);
    });
  }, 60000);
  
  keycloak.onTokenExpired = () => {
    console.log('Token expired, refreshing...');
    updateToken().catch(error => {
      console.error('Failed to refresh expired token:', error);
      keycloak.login();
    });
  };
}