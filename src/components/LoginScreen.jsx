import React, { useState, useEffect } from 'react';
import { config } from '../configLoader';
import { init as initAuth, redirectToLogin, isAuthenticated } from '../services/authService';

const LoginScreen = ({ onAuthSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [authInitializing, setAuthInitializing] = useState(true);

  useEffect(() => {
    // Check if already authenticated on component mount
    const checkAuth = async () => {
      try {
        const authResult = await initAuth();
        if (authResult && isAuthenticated()) {
          onAuthSuccess();
          return;
        }
      } catch (err) {
        console.error('Auth check failed:', err);
        setError('Authentication system initialization failed');
      } finally {
        setAuthInitializing(false);
      }
    };

    checkAuth();
  }, [onAuthSuccess]);

  const handleLogin = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      if (config.isDevelopment && config.authProvider !== 'keycloak') {
        // For development mode with local auth, perform mock login
        const { performDevLogin } = await import('../services/localAuthService');
        const success = await performDevLogin();
        if (success) {
          onAuthSuccess();
        } else {
          setError('Development login failed');
        }
      } else {
        // Use the existing redirectToLogin which handles Keycloak properly
        redirectToLogin();
      }
    } catch (err) {
      console.error('Login failed:', err);
      setError('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getModeDisplayInfo = () => {
    if (config.isDevelopment) {
      return {
        name: 'Development Mode',
        color: '#ef4444',
        authInfo: 'Using mock authentication'
      };
    } else if (config.isIntegration) {
      return {
        name: 'Integration Mode', 
        color: '#f59e0b',
        authInfo: 'Using Keycloak authentication'
      };
    } else if (config.isProduction) {
      return {
        name: 'Production Mode',
        color: '#10b981',
        authInfo: 'Using Keycloak authentication'
      };
    }
    return {
      name: config.displayName || 'Unknown Mode',
      color: '#6b7280',
      authInfo: `Using ${config.authProvider || 'default'} authentication`
    };
  };

  if (authInitializing) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <h1>Admin Portal</h1>
            <p>Initializing authentication...</p>
          </div>
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  const modeInfo = getModeDisplayInfo();

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>Admin Portal</h1>
          <p>Please sign in to continue</p>
        </div>

        {error && (
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            {error}
          </div>
        )}

        <div className="login-content">
          <button 
            onClick={handleLogin} 
            disabled={isLoading}
            className="login-button"
          >
            {isLoading ? (
              <>
                <div className="button-spinner"></div>
                Redirecting to login...
              </>
            ) : (
              'Sign In'
            )}
          </button>

          <div className="login-info">
            <p>{modeInfo.authInfo}</p>
            {config.isDevelopment && (
              <div className="dev-note">
                <strong>Development Note:</strong> 
                In development mode, you may be redirected to a mock login page.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mode indicator */}
      <div 
        className="mode-indicator"
        style={{ backgroundColor: modeInfo.color }}
      >
        {modeInfo.name}
      </div>

      <style jsx>{`
        .login-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
        }

        .login-card {
          background: white;
          border-radius: 12px;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
          padding: 48px;
          width: 100%;
          max-width: 400px;
          margin: 20px;
        }

        .login-header {
          text-align: center;
          margin-bottom: 32px;
        }

        .login-header h1 {
          font-size: 28px;
          font-weight: 700;
          color: #1f2937;
          margin: 0 0 8px 0;
        }

        .login-header p {
          font-size: 16px;
          color: #6b7280;
          margin: 0;
        }

        .error-message {
          background-color: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 24px;
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
        }

        .error-icon {
          font-size: 16px;
        }

        .login-content {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .login-button {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          padding: 14px 24px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 48px;
        }

        .login-button:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        }

        .login-button:disabled {
          opacity: 0.7;
          cursor: not-allowed;
          transform: none;
        }

        .login-info {
          text-align: center;
          color: #6b7280;
          font-size: 14px;
        }

        .login-info p {
          margin: 0;
        }

        .dev-note {
          background-color: #fffbeb;
          border: 1px solid #fed7aa;
          color: #92400e;
          padding: 12px;
          border-radius: 6px;
          margin-top: 16px;
          font-size: 13px;
          text-align: left;
        }

        .loading-spinner, .button-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid #ffffff40;
          border-top: 2px solid #ffffff;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .mode-indicator {
          position: fixed;
          bottom: 20px;
          right: 20px;
          color: white;
          padding: 8px 16px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @media (max-width: 480px) {
          .login-card {
            padding: 32px 24px;
            margin: 16px;
          }
          
          .login-header h1 {
            font-size: 24px;
          }
          
          .mode-indicator {
            bottom: 16px;
            right: 16px;
          }
        }
      `}</style>
    </div>
  );
};

export default LoginScreen;