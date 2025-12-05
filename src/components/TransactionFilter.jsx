import React, { useState, useEffect } from 'react';
import { fetchApi } from '../services/apiService';
import { config } from '../configLoader';
import { v4 as uuidv4 } from 'uuid';

const TransactionFilter = ({ onApplyFilter, onClearFilter, activeTab }) => {
  const [showFilter, setShowFilter] = useState(false);
  const [stateMachineTypes, setStateMachineTypes] = useState([]);
  const [loadingTypes, setLoadingTypes] = useState(false);
  
  // Filter form state
  const [filter, setFilter] = useState({
    transaction_uuid: '',
    state_machine_name: '',
    state_machine_version: '',
    this_node_role: '',
    added_after: '',
    added_before: '',
    confirmed_after: '',
    confirmed_before: '',
    completed_after: '',
    completed_before: '',
    is_completed: '',
    is_confirmed: ''
  });

  // Load state machine types on component mount
  useEffect(() => {
    const fetchStateMachineTypes = async () => {
      setLoadingTypes(true);
      try {
        if (config.isDevelopment) {
          // Mock data for development
          await new Promise(resolve => setTimeout(resolve, 500));
          
          const mockTypes = [
            { name: 'node_join', version: '0.1.0' },
            { name: 'data_sync', version: '0.1.0' },
            { name: 'config_update', version: '0.1.0' },
            { name: 'health_check', version: '0.2.0' }
          ];
          
          setStateMachineTypes(mockTypes);
        } else {
          // In integration/production mode, make a real API call
          const response = await fetchApi('state_machines/list');
          setStateMachineTypes(response || []);
        }
      } catch (err) {
        console.error('Failed to fetch state machine types:', err);
      } finally {
        setLoadingTypes(false);
      }
    };

    fetchStateMachineTypes();
  }, []);

  // Reset filter when active tab changes
  useEffect(() => {
    handleClearFilter();
  }, [activeTab]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // For checkbox inputs, use the checked value
    const inputValue = type === 'checkbox' ? checked : value;
    
    setFilter(prev => ({
      ...prev,
      [name]: inputValue
    }));
  };

  // Apply filter and close the filter panel
  const handleApplyFilter = () => {
    // Convert filter state to API query params, removing empty values
    const filterParams = Object.entries(filter).reduce((acc, [key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        // For checkboxes, convert to boolean string
        if (typeof value === 'boolean') {
          acc[key] = value.toString();
        } else {
          acc[key] = value;
        }
      }
      return acc;
    }, {});
    
    onApplyFilter(filterParams);
    setShowFilter(false);
  };

  // Clear all filter fields
  const handleClearFilter = () => {
    setFilter({
      transaction_uuid: '',
      state_machine_name: '',
      state_machine_version: '',
      this_node_role: '',
      added_after: '',
      added_before: '',
      confirmed_after: '',
      confirmed_before: '',
      completed_after: '',
      completed_before: '',
      is_completed: '',
      is_confirmed: ''
    });
    
    onClearFilter();
  };

  // Generate options for state machine name select
  const getStateMachineNameOptions = () => {
    const uniqueNames = [...new Set(stateMachineTypes.map(type => type.name))];
    
    return uniqueNames.map(name => (
      <option key={name} value={name}>
        {name}
      </option>
    ));
  };

  // Generate options for state machine version select based on selected name
  const getStateMachineVersionOptions = () => {
    if (!filter.state_machine_name) return null;
    
    const versions = stateMachineTypes
      .filter(type => type.name === filter.state_machine_name)
      .map(type => type.version);
    
    return versions.map(version => (
      <option key={version} value={version}>
        {version}
      </option>
    ));
  };

  return (
    <div className="transaction-filter">
      <button 
        className="filter-toggle-button"
        onClick={() => setShowFilter(!showFilter)}
      >
        {showFilter ? 'Hide Filter' : 'Show Filter'}
      </button>
      
      {showFilter && (
        <div className="filter-panel">
          <h4 className="filter-header">Filter Transactions</h4>
          
          <div className="filter-form">
            <div className="filter-row">
              <div className="filter-field">
                <label htmlFor="transaction_uuid">Transaction UUID</label>
                <input
                  type="text"
                  id="transaction_uuid"
                  name="transaction_uuid"
                  value={filter.transaction_uuid}
                  onChange={handleInputChange}
                  placeholder="UUID"
                />
              </div>
              
              <div className="filter-field">
                <label htmlFor="this_node_role">Node Role</label>
                <select
                  id="this_node_role"
                  name="this_node_role"
                  value={filter.this_node_role}
                  onChange={handleInputChange}
                >
                  <option value="">Any</option>
                  <option value="initiator">Initiator</option>
                  <option value="participant">Participant</option>
                </select>
              </div>
            </div>
            
            <div className="filter-row">
              <div className="filter-field">
                <label htmlFor="state_machine_name">State Machine</label>
                <select
                  id="state_machine_name"
                  name="state_machine_name"
                  value={filter.state_machine_name}
                  onChange={handleInputChange}
                  disabled={loadingTypes}
                >
                  <option value="">Any</option>
                  {getStateMachineNameOptions()}
                </select>
              </div>
              
              <div className="filter-field">
                <label htmlFor="state_machine_version">Version</label>
                <select
                  id="state_machine_version"
                  name="state_machine_version"
                  value={filter.state_machine_version}
                  onChange={handleInputChange}
                  disabled={!filter.state_machine_name || loadingTypes}
                >
                  <option value="">Any</option>
                  {getStateMachineVersionOptions()}
                </select>
              </div>
            </div>
            
            <div className="filter-row date-filters">
              <div className="filter-field">
                <label htmlFor="added_after">Added Between</label>
                <div className="date-range">
                  <input
                    type="datetime-local"
                    id="added_after"
                    name="added_after"
                    value={filter.added_after}
                    onChange={handleInputChange}
                  />
                  <span>and</span>
                  <input
                    type="datetime-local"
                    id="added_before"
                    name="added_before"
                    value={filter.added_before}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>
            
            {(activeTab === 'completed' || activeTab === 'failed') && (
              <div className="filter-row date-filters">
                <div className="filter-field">
                  <label htmlFor="completed_after">Completed Between</label>
                  <div className="date-range">
                    <input
                      type="datetime-local"
                      id="completed_after"
                      name="completed_after"
                      value={filter.completed_after}
                      onChange={handleInputChange}
                    />
                    <span>and</span>
                    <input
                      type="datetime-local"
                      id="completed_before"
                      name="completed_before"
                      value={filter.completed_before}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              </div>
            )}
            
            <div className="filter-footer">
              <button 
                className="clear-filter"
                onClick={handleClearFilter}
              >
                Clear Filter
              </button>
              <button 
                className="apply-filter"
                onClick={handleApplyFilter}
              >
                Apply Filter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionFilter;