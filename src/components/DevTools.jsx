import { useState } from 'react';
import { fetchApi } from './apiService';
import { config } from '../configLoader';

const DevTools = () => {
  const [expanded, setExpanded] = useState(false);
  const [currentState, setCurrentState] = useState(localStorage.getItem('mockConnectionState') || 'new');
  
  // Only show in development mode
  if (!config.isDevelopment) {
    return null;
  }
  
  const changeConnectionState = async (state) => {
    localStorage.setItem('mockConnectionState', state);
    setCurrentState(state);
    // Force reload to see the new state
    window.location.reload();
  };
  
  const cycleToNextState = async () => {
    try {
      await fetchApi('dev/next-state');
      setCurrentState(localStorage.getItem('mockConnectionState'));
      // Force reload to see the new state
      window.location.reload();
    } catch (err) {
      console.error('Failed to cycle state:', err);
    }
  };
  
  return (
    <div className={`dev-tools ${expanded ? 'expanded' : 'collapsed'}`}>
      <div className="dev-tools-header" onClick={() => setExpanded(!expanded)}>
        🛠️ Dev Tools {expanded ? '▼' : '▲'}
      </div>
      
      {expanded && (
        <div className="dev-tools-content">
          <h4>Connection State: <span className={`state-${currentState}`}>{currentState}</span></h4>
          
          <div className="dev-tools-buttons">
            <button 
              onClick={() => changeConnectionState('new')}
              className={currentState === 'new' ? 'active' : ''}
            >
              New
            </button>
            <button 
              onClick={() => changeConnectionState('pending')}
              className={currentState === 'pending' ? 'active' : ''}
            >
              Pending
            </button>
            <button 
              onClick={() => changeConnectionState('rejected')}
              className={currentState === 'rejected' ? 'active' : ''}
            >
              Rejected
            </button>
            <button 
              onClick={() => changeConnectionState('connected')}
              className={currentState === 'connected' ? 'active' : ''}
            >
              Connected
            </button>
          </div>
          
          <button className="cycle-button" onClick={cycleToNextState}>
            Cycle to Next State
          </button>
          
          <p className="dev-note">
            Changes will reload the page to update the state.
          </p>
        </div>
      )}
    </div>
  );
};

export default DevTools;