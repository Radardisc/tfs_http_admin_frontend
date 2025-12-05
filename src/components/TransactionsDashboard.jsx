import { useState, useEffect } from 'react';
import { fetchApi } from '../services/apiService';
import { config } from '../configLoader';
import { v4 as uuidv4 } from 'uuid';
import TransactionFilter from './TransactionFilter';
import './TransactionFilter.css';

const TransactionsDashboard = () => {
  const [activeTab, setActiveTab] = useState('active');
  const [transactions, setTransactions] = useState({
    active: [],
    completed: [],
    failed: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [currentFilter, setCurrentFilter] = useState({});
  const [isFiltered, setIsFiltered] = useState(false);

  useEffect(() => {
    // Load all transaction types on initial render with no filter
    loadTransactions('active', {});
    loadTransactions('completed', {});
    loadTransactions('failed', {});
  }, []);

  const loadTransactions = async (status = activeTab, filterParams = {}) => {
    setLoading(true);
    try {
      // Start with the base query parameter for transaction status
      let endpoint = `admin/transactions/list?transaction_status=${status}`;
      
      // Add filter parameters to the query string
      if (Object.keys(filterParams).length > 0) {
        const queryParams = new URLSearchParams();
        
        // Add each filter parameter to the query string
        Object.entries(filterParams).forEach(([key, value]) => {
          if (value !== '' && value !== null && value !== undefined) {
            queryParams.append(key, value);
          }
        });
        
        // Append the query string to the endpoint
        const additionalParams = queryParams.toString();
        if (additionalParams) {
          endpoint += `&${additionalParams}`;
        }
      }
      
      if (config.isDevelopment) {
        // In development mode, use mock data after a short delay
        await new Promise(resolve => setTimeout(resolve, 700));
        
        // We keep the current state for tabs we're not loading
        setTransactions(prevTransactions => ({
          ...prevTransactions,
          [status]: prevTransactions[status] // Keep mock data if already there
        }));
      } else {
        // In integration/production mode, make a real API call
        const response = await fetchApi(endpoint);
        
        // Update the transactions state for the current tab
        setTransactions(prevTransactions => ({
          ...prevTransactions,
          [status]: response || []
        }));
      }
    } catch (err) {
      console.error(`Failed to fetch ${status} transactions:`, err);
      setError(`Failed to load ${status} transactions. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  // Handle tab change
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    // Reapply current filter when changing tabs
    if (isFiltered) {
      loadTransactions(tab, currentFilter);
    }
  };

  // Handle applying a filter
  const handleApplyFilter = (filterParams) => {
    setCurrentFilter(filterParams);
    setIsFiltered(Object.keys(filterParams).length > 0);
    loadTransactions(activeTab, filterParams);
  };

  // Handle clearing a filter
  const handleClearFilter = () => {
    setCurrentFilter({});
    setIsFiltered(false);
    loadTransactions(activeTab, {});
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  // Development mode: Add mock transaction
  const addMockTransaction = (status) => {
    if (!config.isDevelopment) return;
    
    const now = new Date();
    const added = new Date(now.getTime() - Math.floor(Math.random() * 24 * 3600000));
    
    let confirmed = null;
    let completed = null;
    
    // Add appropriate timestamps based on status
    if (status === 'active' || status === 'completed' || status === 'failed') {
      confirmed = new Date(added.getTime() + 5000); // 5 seconds after added
      
      if (status === 'completed' || status === 'failed') {
        completed = new Date(confirmed.getTime() + 10000); // 10 seconds after confirmed
      }
    }
    
    const newTransaction = {
      transaction_id: {
        transaction_uuid: uuidv4(),
        state_machine_type: {
          name: ["data_sync", "node_join", "config_update"][Math.floor(Math.random() * 3)],
          version: "0.1.0"
        }
      },
      this_node_role: Math.random() > 0.5 ? "initiator" : "participant",
      state_machine: JSON.stringify({
        current_state: status,
        last_message: `Transaction ${status === 'completed' ? 'completed successfully' : 
                      status === 'failed' ? 'failed' : 'is in progress'}`,
        created_by: "admin"
      }),
      state_machine_result_code: status === 'completed' ? "Completed" : 
                               status === 'failed' ? "Abort" : "Continue",
      added: added.toISOString(),
      confirmed: confirmed ? confirmed.toISOString() : null,
      completed: completed ? completed.toISOString() : null
    };
    
    setTransactions(prev => ({
      ...prev,
      [status]: [newTransaction, ...prev[status]]
    }));
  };

  // Handle showing transaction details
  const handleShowDetails = (transaction) => {
    setSelectedTransaction(transaction);
    setModalOpen(true);
  };

  // Handle closing the modal
  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedTransaction(null);
  };

  // Get transaction counts
  const getTransactionCounts = () => {
    return {
      active: transactions.active.length,
      completed: transactions.completed.length,
      failed: transactions.failed.length,
      total: transactions.active.length + transactions.completed.length + transactions.failed.length
    };
  };

  const counts = getTransactionCounts();

  return (
    <div className="transactions-dashboard">
      {/* <div className="transactions-header">
        <h3>Grid Transactions</h3>
        {counts.total > 0 && (
          <div className="transaction-stats">
            <span className="stat">
              Total: <strong>{counts.total}</strong>
            </span>
            <span className="stat">
              Active: <strong>{counts.active}</strong>
            </span>
            <span className="stat">
              Completed: <strong>{counts.completed}</strong>
            </span>
            <span className="stat">
              Failed: <strong>{counts.failed}</strong>
            </span>
          </div>
        )}
      </div> */}

      <div className="transaction-tabs">
        <button 
          className={`tab-button ${activeTab === 'active' ? 'active' : ''}`}
          onClick={() => handleTabChange('active')}
        >
          Active Transactions
        </button>
        <button 
          className={`tab-button ${activeTab === 'completed' ? 'active' : ''}`}
          onClick={() => handleTabChange('completed')}
        >
          Completed Transactions
        </button>
        <button 
          className={`tab-button ${activeTab === 'failed' ? 'active' : ''}`}
          onClick={() => handleTabChange('failed')}
        >
          Failed Transactions
        </button>
      </div>

      {/* Transaction Filter */}
      <TransactionFilter
        onApplyFilter={handleApplyFilter}
        onClearFilter={handleClearFilter}
        activeTab={activeTab}
      />

      {/* Filter indicator */}
      {isFiltered && (
        <div className="filter-indicator">
          <span>Filtered results</span>
          <button 
            className="clear-filter-button"
            onClick={handleClearFilter}
          >
            Clear Filter
          </button>
        </div>
      )}

      <div className="transactions-content">
        {loading ? (
          <div className="loading-spinner">Loading transactions...</div>
        ) : error ? (
          <div className="error-message">
            {error}
            <button onClick={() => loadTransactions(activeTab, currentFilter)} className="retry-button">
              Retry
            </button>
          </div>
        ) : (
          <div className="transactions-list">
            {transactions[activeTab]?.length > 0 ? (
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th>Transaction UUID</th>
                    <th>State Machine Type</th>
                    <th>Role</th>
                    <th>Result Code</th>
                    <th>Added</th>
                    <th>Confirmed</th>
                    <th>Completed</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions[activeTab].map(transaction => (
                    <tr key={transaction.transaction_id.transaction_uuid}>
                      <td className="uuid-cell">
                        <span className="uuid-truncated" title={transaction.transaction_id.transaction_uuid}>
                          {transaction.transaction_id.transaction_uuid.substring(0, 8)}...
                        </span>
                      </td>
                      <td>{`${transaction.transaction_id.state_machine_type.name} (${transaction.transaction_id.state_machine_type.version})`}</td>
                      <td>{transaction.this_node_role || 'N/A'}</td>
                      <td className={`status-${transaction.state_machine_result_code.toLowerCase()}`}>
                        {transaction.state_machine_result_code}
                      </td>
                      <td>{formatDate(transaction.added)}</td>
                      <td>{formatDate(transaction.confirmed)}</td>
                      <td>{formatDate(transaction.completed)}</td>
                      <td>
                        <button 
                          className="transaction-action-button details"
                          onClick={() => handleShowDetails(transaction)}
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <p>No {activeTab} transactions found{isFiltered ? ' matching the filter criteria.' : '.'}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Development mode controls */}
      {config.isDevelopment && (
        <div className="dev-controls">
          <h3>Development Controls</h3>
          <div className="dev-buttons">
            <button 
              onClick={() => addMockTransaction('active')}
              className="dev-button add-active"
            >
              Add Active Transaction
            </button>
            <button 
              onClick={() => addMockTransaction('completed')}
              className="dev-button add-completed"
            >
              Add Completed Transaction
            </button>
            <button 
              onClick={() => addMockTransaction('failed')}
              className="dev-button add-failed"
            >
              Add Failed Transaction
            </button>
            <button 
              onClick={() => {
                setTransactions({
                  active: [],
                  completed: [],
                  failed: []
                });
                setIsFiltered(false);
                setCurrentFilter({});
              }}
              className="dev-button clear"
            >
              Clear All
            </button>
          </div>
        </div>
      )}

      {/* Transaction Details Modal */}
      {modalOpen && selectedTransaction && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3>Transaction Details</h3>
              <button className="close-button" onClick={handleCloseModal}>×</button>
            </div>
            
            <div className="modal-content">
              <div className="transaction-details">
                <div className="detail-group">
                  <h4>Transaction Information</h4>
                  <div className="detail-row">
                    <span className="detail-label">UUID:</span>
                    <span className="detail-value">{selectedTransaction.transaction_id.transaction_uuid}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">State Machine:</span>
                    <span className="detail-value">
                      {selectedTransaction.transaction_id.state_machine_type.name} (v{selectedTransaction.transaction_id.state_machine_type.version})
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Role:</span>
                    <span className="detail-value">{selectedTransaction.this_node_role || 'N/A'}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Result Code:</span>
                    <span className={`detail-value status-${selectedTransaction.state_machine_result_code.toLowerCase()}`}>
                      {selectedTransaction.state_machine_result_code}
                    </span>
                  </div>
                </div>
                
                <div className="detail-group">
                  <h4>Timeline</h4>
                  <div className="detail-row">
                    <span className="detail-label">Added:</span>
                    <span className="detail-value">{formatDate(selectedTransaction.added)}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Confirmed:</span>
                    <span className="detail-value">{formatDate(selectedTransaction.confirmed)}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Completed:</span>
                    <span className="detail-value">{formatDate(selectedTransaction.completed)}</span>
                  </div>
                </div>
                
                <div className="detail-group">
                  <h4>State Machine Data</h4>
                  <pre className="state-machine-json">
                    {JSON.stringify(JSON.parse(selectedTransaction.state_machine), null, 2)}
                  </pre>
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <button className="close-button-secondary" onClick={handleCloseModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionsDashboard;