import { useState, useEffect } from 'react';
import { fetchApi } from '../services/apiService';
import { config } from '../configLoader';

// Define connection states
const ConnectionState = {
  LOADING: 'loading',
  NEW: 'new',
  PENDING: 'pending',
  REJECTED: 'rejected',
  CONNECTED: 'connected',
  ERROR: 'error'
};

const ConnectionDashboard = () => {
  const [connectionState, setConnectionState] = useState(ConnectionState.LOADING);
  const [statusData, setStatusData] = useState(null);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    uuid: '',
    address: '',
    name: ''
  });


  // Get the configured join request status endpoint
  const joinRequestStatusEndpoint = config.endpoints.joinRequestStatus || '/transactions/join_grid/v0_1_0/join_request_status';

  const fetchConnectionStatus = async () => {
    try {
      const data = await fetchApi(joinRequestStatusEndpoint);
      setStatusData(data);

      // Determine connection state based on response
      if (data.is_connected) {
        setConnectionState(ConnectionState.CONNECTED);
      } else if (data.approval_result) {
        setConnectionState(ConnectionState.REJECTED);
      } else if (data.submitted) {
        setConnectionState(ConnectionState.PENDING);
      } else {
        setConnectionState(ConnectionState.NEW);
      }
    } catch (err) {
      console.error('Failed to fetch connection status:', err);
      setError('Could not retrieve connection status. Please try again later.');
      setConnectionState(ConnectionState.ERROR);
    }
  };

  // Load connection status on component mount
  useEffect(() => {
    fetchConnectionStatus();
    
    // Poll for updates if in PENDING state
    let intervalId;
    if (connectionState === ConnectionState.PENDING) {
      intervalId = setInterval(fetchConnectionStatus, 5000); // Check every 5 seconds
    }
    
    // Clean up interval on component unmount or state change
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [connectionState]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  // Handle join request submission
  const handleJoinRequest = async (e) => {
    e.preventDefault();
    
    try {
      const joinEndpoint = config.endpoints.joinRequest || 'join_grid/v0_1_0/join_request';
      await fetchApi(joinEndpoint, {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      
      // Refetch status after submission
      fetchConnectionStatus();
    } catch (err) {
      console.error('Failed to submit join request:', err);
      setError('Failed to submit join request. Please try again.');
    }
  };

  // Different UI based on connection state
  const renderContent = () => {
    switch (connectionState) {
      case ConnectionState.LOADING:
        return (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Checking connection status...</p>
          </div>
        );

      case ConnectionState.NEW:
        return (
          <div className="new-connection">
            <h2>Join Network</h2>
            <p>This node is not connected to any network. Please enter the details below to submit a join request.</p>
            
            {error && <div className="error-message">{error}</div>}
            
            <form onSubmit={handleJoinRequest} className="join-form">
              <div className="form-group">
                <label htmlFor="uuid">UUID:</label>
                <input 
                  type="text"
                  id="uuid"
                  name="uuid"
                  value={formData.uuid}
                  onChange={handleInputChange}
                  placeholder="Enter UUID"
                  required
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="address">Address:</label>
                <input 
                  type="text"
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Enter address"
                  required
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="name">Name:</label>
                <input 
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter name"
                  required
                />
              </div>
              
              <button type="submit" className="submit-button">Request to Join Network</button>
            </form>
          </div>
        );

      case ConnectionState.PENDING:
        return (
          <div className="pending-connection">
            <h2>Join Request Pending</h2>
            <div className="status-card">
              <div className="status-icon pending"></div>
              <div className="status-details">
                <p>Your request to join the network has been submitted and is pending approval.</p>
                <p><strong>Submitted:</strong> {new Date(statusData.submitted).toLocaleString()}</p>
                {statusData.initial_contact_node && (
                  <div className="node-details">
                    <p><strong>Initial Contact Node:</strong></p>
                    <p>Name: {statusData.initial_contact_node.name}</p>
                    <p>Address: {statusData.initial_contact_node.address}</p>
                  </div>
                )}
              </div>
            </div>
            <p className="status-message">Please wait while your request is being processed. This page will automatically update when there's a change in your request status.</p>
          </div>
        );

      case ConnectionState.REJECTED:
        return (
          <div className="rejected-connection">
            <h2>Join Request Rejected</h2>
            <div className="status-card">
              <div className="status-icon rejected"></div>
              <div className="status-details">
                <p>Your request to join the network has been rejected.</p>
                {statusData.approval_result && (
                  <div className="rejection-details">
                    <p><strong>Reason:</strong> {statusData.approval_result.reason}</p>
                    <p><strong>Rejected at:</strong> {new Date(statusData.approval_result.timestamp).toLocaleString()}</p>
                  </div>
                )}
              </div>
            </div>
            <button onClick={() => setConnectionState(ConnectionState.NEW)} className="retry-button">
              Submit New Request
            </button>
          </div>
        );

      case ConnectionState.CONNECTED:
        return (
          <div className="connected-state">
            <h2>Connected to Network</h2>
            <div className="status-card">
              <div className="status-icon connected"></div>
              <div className="status-details">
                <p>This node is successfully connected to the network.</p>
              </div>
            </div>
            <div className="dashboard-navigation">
              <h3>Network Management</h3>
              <div className="dashboard-actions">
                <button onClick={() => window.location.href = `${config.uiBasePath}/dashboard`} className="primary-button">
                  Go to Main Dashboard
                </button>
              </div>
            </div>
          </div>
        );

      case ConnectionState.ERROR:
        return (
          <div className="error-state">
            <h2>Connection Error</h2>
            <p className="error-message">{error}</p>
            <button onClick={fetchConnectionStatus} className="retry-button">
              Retry
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="connection-dashboard">
      <header className="dashboard-header">
        <h1>Node Connection Status</h1>
      </header>
      <div className="dashboard-content">
        {renderContent()}
      </div>
    </div>
  );
};

export default ConnectionDashboard;