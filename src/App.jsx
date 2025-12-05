import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import ConnectionDashboard from './components/ConnectionDashboard';
import NodeGuard from './components/NodeGuard';
import './components/Dashboard.css';
import './components/ConnectionDashboard.css';
import './components/DevTools.css';
import { config } from './configLoader';
import { fetchApi } from './services/apiService';
import { getUser, logout } from './services/authService';
import AuthGuard from './components/AuthGuard';

// Simple header component with user info and logout button
const Header = ({ user, onLogout }) => (
  <header className="app-header">
    <div className="app-title">Admin Portal</div>
    <div className="user-controls">
      <span className="user-name">{user?.name || 'User'}</span>
      <button onClick={onLogout} className="logout-button">Logout</button>
    </div>
  </header>
);

function AppContent() {
  const [user, setUser] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Fetch user info and connection status
  useEffect(() => {
    const fetchUserAndConnectionStatus = async () => {
      try {
        // Get user info
        const userInfo = getUser();
        if (userInfo) {
          setUser(userInfo);
        }
        
        // Check connection status
        const status = await fetchApi(config.endpoints.joinRequestStatus);
        setIsConnected(status.is_connected || false);
      } catch (error) {
        console.error('Failed to fetch data:', error);
        // Default to not connected if can't determine status
        setIsConnected(false);
      } finally {
        setLoading(false);
      }
    };
    
    fetchUserAndConnectionStatus();
  }, []);
  
  const handleLogout = () => {
    logout();
  };
  
  if (loading) {
    return <div className="loading">Loading application data...</div>;
  }
  
  return (
    <div className="app-container">
      <Header user={user} onLogout={handleLogout} />
      
      <BrowserRouter basename={config.uiBasePath}>
        <div className="app-content">
          <Routes>
            {/* Show ConnectionDashboard if not connected, otherwise show Dashboard */}
            <Route path="/" element={isConnected ? <Dashboard /> : <ConnectionDashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/connection" element={<ConnectionDashboard />} />
            {/* Fallback route */}
            <Route path="*" element={isConnected ? <Dashboard /> : <ConnectionDashboard />} />
          </Routes>
        </div>
      </BrowserRouter>
    </div>
  );
}

function App() {
  return (
    <NodeGuard>
      <AuthGuard>
        <AppContent />
      </AuthGuard>
    </NodeGuard>
  );
}

export default App;