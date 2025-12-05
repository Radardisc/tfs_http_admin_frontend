import { useState, useEffect } from 'react';
import { fetchApi } from '../services/apiService';
import { getUser, logout } from '../services/authService';
import NodeDashboard from './NodeDashboard';
import TransactionsDashboard from './TransactionsDashboard';
import './Dashboard.css'; // Main dashboard layout
import './NodeDashboard.css'; // Node dashboard styles
import './TransactionsDashboard.css'; // Transaction dashboard styles

const Dashboard = () => {
  const [activeSection, setActiveSection] = useState('nodes');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const user = getUser();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 800));
        setLoading(false);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
        setError('Failed to load dashboard data. Please try again later.');
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Handle sidebar menu item click
  const handleSectionChange = (section) => {
    setActiveSection(section);
  };

  // Render the active section content
  const renderActiveSection = () => {
    switch (activeSection) {
      case 'nodes':
        return <NodeDashboard />;
      case 'transactions':
        return <TransactionsDashboard />;
      case 'settings':
        return (
          <div className="placeholder-section">
            <h2>Settings</h2>
            <p>System settings section is under development.</p>
          </div>
        );
      default:
        return <NodeDashboard />;
    }
  };

  if (loading) {
    return (
      <div className="dashboard loading">
        <div className="loading-spinner">Loading dashboard data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard error">
        <div className="error-message">{error}</div>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Sidebar */}
      <div className="dashboard-sidebar">
        
        <nav className="sidebar-nav">
          <ul>
            <li 
              className={activeSection === 'nodes' ? 'active' : ''}
              onClick={() => handleSectionChange('nodes')}
            >
              <span className="nav-icon">🖧</span> Nodes
            </li>
            <li 
              className={activeSection === 'transactions' ? 'active' : ''}
              onClick={() => handleSectionChange('transactions')}
            >
              <span className="nav-icon">⟳</span> Transactions
            </li>
            <li 
              className={activeSection === 'settings' ? 'active' : ''}
              onClick={() => handleSectionChange('settings')}
            >
              <span className="nav-icon">⚙</span> Settings
            </li>
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button className="logout-button" onClick={() => logout()}>Logout</button>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="dashboard-content">
        <header className="content-header">
          <h1>{activeSection.charAt(0).toUpperCase() + activeSection.slice(1)}</h1>
        </header>
        
        <main className="content-body">
          {renderActiveSection()}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;