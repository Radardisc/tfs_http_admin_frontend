// src/components/AuthGuard.jsx
import { useEffect, useState } from 'react';
import { init as initAuth, isAuthenticated, redirectToLogin } from '../services/authService';
import { config } from '../configLoader';
import LoginScreen from './LoginScreen';

const AuthGuard = ({ children }) => {
  const [authInitialized, setAuthInitialized] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [showLoginScreen, setShowLoginScreen] = useState(false);

  useEffect(() => {
    // Initialize authentication on component mount
    const setupAuth = async () => {
      try {
        // Initialize the auth service based on the provider
        const authResult = await initAuth();
        setAuthInitialized(true);
        setAuthenticated(authResult);
        
        // If not authenticated after initialization, show login screen
        if (!authResult) {
          setShowLoginScreen(true);
        }
      } catch (error) {
        console.error('Failed to initialize authentication:', error);
        setAuthInitialized(true);
        setAuthenticated(false);
        setShowLoginScreen(true);
      }
    };

    setupAuth();
  }, []);

  const handleAuthSuccess = () => {
    setAuthenticated(true);
    setShowLoginScreen(false);
  };

  // Get mode-specific styling
  const getModeStyles = () => {
    const baseStyles = {
      position: 'fixed',
      bottom: '10px',
      right: '10px',
      color: 'white',
      padding: '5px 10px',
      borderRadius: '4px',
      fontSize: '12px',
      zIndex: 9999,
    };
    
    // Different background colors for each mode
    if (config.backgroundRGB) {
      return { ...baseStyles, background: config.backgroundRGB };
    }
    
    return baseStyles;
  };

  // Get mode display name
  const getModeDisplayName = () => {
    if (config.displayName) {
      return config.displayName;
    }

    return "UNKNOWN MODE";
  };
  
  // Show auth provider information
  const getAuthProviderInfo = () => {
    if (config.authProvider === 'keycloak') {
      return ' (Using Keycloak)';
    } else if (config.isDevelopment) {
      return ' (Using Fake Auth)';
    }
    return '';
  };

  // If auth isn't initialized yet, show a loading indicator
  if (!authInitialized) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        color: '#666'
      }}>
        Loading authentication...
      </div>
    );
  }

  // If not authenticated, show the login screen
  if (!authenticated || showLoginScreen) {
    return <LoginScreen onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <>
      {children}
      
      {/* Show mode indicator */}
      {(config.isDevelopment || config.isIntegration || config.isProduction) && (
        <div style={getModeStyles()}>
          {getModeDisplayName()}
          {getAuthProviderInfo()}
        </div>
      )}
    </>
  );
};

export default AuthGuard;