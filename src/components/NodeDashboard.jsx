import { useState, useEffect } from 'react';
import { fetchApi } from '../services/apiService';
import { config } from '../configLoader';
import { v4 as uuidv4 } from 'uuid';

const NodeDashboard = () => {
  const [activeTab, setActiveTab] = useState('active');
  const [nodes, setNodes] = useState({
    active: [],
    candidate: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [candidateDetails, setCandidateDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Load nodes based on active tab
  const loadNodes = async (status = activeTab) => {
    setLoading(true);
    try {
      // Make API call to fetch nodes with the specified status
      const endpoint = `admin/nodes/list?node_status=${status}`;
      
      if (config.isDevelopment) {
        // In development mode, use mock data after a short delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // We keep the current state for tabs we're not loading
        setNodes(prevNodes => ({
          ...prevNodes,
          [status]: prevNodes[status] // Keep mock data if already there
        }));
      } else {
        // In integration/production mode, make a real API call
        const response = await fetchApi(endpoint);
        
        // Update the nodes state for the current tab
        setNodes(prevNodes => ({
          ...prevNodes,
          [status]: response || []
        }));
      }
    } catch (err) {
      console.error(`Failed to fetch ${status} nodes:`, err);
      setError(`Failed to load ${status} nodes. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial load for active nodes
    loadNodes('active');
    // Also load candidate nodes so we have data for both tabs
    loadNodes('candidate');
  }, []);

  // Handle tab change
  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  // Development mode: Add mock node
  const addMockNode = (type) => {
    if (!config.isDevelopment) return;
    
    const newNode = {
      uuid: uuidv4(),
      name: `${type === 'active' ? 'Active' : 'Candidate'} Node ${nodes[type].length + 1}`
    };
    
    setNodes(prevNodes => ({
      ...prevNodes,
      [type]: [...prevNodes[type], newNode]
    }));
  };

  // Node action handlers
  const handleNodeDetails = (node) => {
    // Placeholder for node details functionality
    console.log('View details for node:', node);
    // This could open a modal or navigate to a details page
  };

  // Handle opening the process request modal
  const handleProcessRequest = async (node) => {
    setSelectedNode(node);
    setLoadingDetails(true);
    setCandidateDetails(null);
    setComment('');
    setFormError('');
    setModalOpen(true);
    
    try {
      // In development mode, generate mock candidate details
      if (config.isDevelopment) {
        await new Promise(resolve => setTimeout(resolve, 700)); // Simulate API delay
        
        const mockCandidateDetails = {
          node_id: {
            uuid: node.uuid,
            name: node.name
          },
          node_admin_on_candidate: {
            admin_uuid: uuidv4(),
            name: `Admin for ${node.name}`,
            contact_info: `admin@${node.name.toLowerCase().replace(/\s+/g, '-')}.com`
          },
          created_at: new Date().toISOString()
        };
        
        setCandidateDetails(mockCandidateDetails);
      } else {
        // In integration/production mode, make a real API call
        const response = await fetchApi(`${config.endpoints.getCandidateApplication}?node_uuid=${node.uuid}`);
        setCandidateDetails(response);
      }
    } catch (err) {
      console.error('Failed to fetch candidate details:', err);
      setFormError('Failed to load candidate details. Please try again.');
    } finally {
      setLoadingDetails(false);
    }
  };

  // Handle closing the modal
  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedNode(null);
    setCandidateDetails(null);
    setComment('');
    setFormError('');
  };

  // Handle form submission (approve or reject)
  const handleSubmitApproval = async (approved) => {
    if (!comment.trim()) {
      setFormError('Comment is required');
      return;
    }
    
    setSubmitting(true);
    setFormError('');
    
    try {
      const currentAdminUuid = uuidv4(); // In a real app, this would come from authentication
      
      const requestData = {
        approval_result: {
          approved,
          comment: comment.trim()
        },
        node_admin: {
          admin_uuid: currentAdminUuid,
          name: "Current Admin", // This would come from authenticated user
          contact_info: "admin@example.com" // This would come from authenticated user
        },
        node_to_approve_uuid: selectedNode.uuid
      };
      
      if (config.isDevelopment) {
        // In development mode, simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Update the nodes lists based on approval decision
        if (approved) {
          // Move from candidate to active
          setNodes(prevNodes => ({
            active: [...prevNodes.active, { ...selectedNode, name: `${selectedNode.name} (Approved)` }],
            candidate: prevNodes.candidate.filter(n => n.uuid !== selectedNode.uuid)
          }));
        } else {
          // Remove from candidate list
          setNodes(prevNodes => ({
            ...prevNodes,
            candidate: prevNodes.candidate.filter(n => n.uuid !== selectedNode.uuid)
          }));
        }
        
        console.log('Development mode - Approval decision:', requestData);
      } else {
        // In integration/production mode, make a real API call
        await fetchApi(config.endpoints.submitApprovalResult, {
          method: 'POST',
          body: JSON.stringify(requestData)
        });
        
        // Reload the node lists
        loadNodes('active');
        loadNodes('candidate');
      }
      
      // Close the modal after successful submission
      handleCloseModal();
    } catch (err) {
      console.error('Failed to submit approval decision:', err);
      setFormError('Failed to submit approval decision. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  return (
    <div className="node-dashboard">
      <div className="node-tabs">
        <button 
          className={`tab-button ${activeTab === 'active' ? 'active' : ''}`}
          onClick={() => handleTabChange('active')}
        >
          Active Nodes
        </button>
        <button 
          className={`tab-button ${activeTab === 'candidate' ? 'active' : ''}`}
          onClick={() => handleTabChange('candidate')}
        >
          Candidate Nodes
        </button>
      </div>

      <div className="node-content">
        {loading ? (
          <div className="loading-spinner">Loading nodes...</div>
        ) : error ? (
          <div className="error-message">
            {error}
            <button onClick={() => loadNodes(activeTab)} className="retry-button">
              Retry
            </button>
          </div>
        ) : (
          <div className="node-list">
            {nodes[activeTab]?.length > 0 ? (
              <table className="nodes-table">
                <thead>
                  <tr>
                    <th>UUID</th>
                    <th>Name</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {nodes[activeTab].map(node => (
                    <tr key={node.uuid}>
                      <td className="uuid-cell">
                        <span className="uuid-truncated" title={node.uuid}>
                          {node.uuid.substring(0, 8)}...
                        </span>
                      </td>
                      <td>{node.name}</td>
                      <td className="actions-cell">
                        <button 
                          className="node-action-button details"
                          onClick={() => handleNodeDetails(node)}
                        >
                          Details
                        </button>
                        {activeTab === 'candidate' && (
                          <button 
                            className="node-action-button process"
                            onClick={() => handleProcessRequest(node)}
                          >
                            Process Request
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <p>No {activeTab} nodes found.</p>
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
              onClick={() => addMockNode('active')}
              className="dev-button add-active"
            >
              Add Active Node
            </button>
            <button 
              onClick={() => addMockNode('candidate')}
              className="dev-button add-candidate"
            >
              Add Candidate Node
            </button>
            <button 
              onClick={() => {
                setNodes({ active: [], candidate: [] });
              }}
              className="dev-button clear"
            >
              Clear All Nodes
            </button>
          </div>
        </div>
      )}

      {/* Process Request Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3>Process Node Request</h3>
              <button className="close-button" onClick={handleCloseModal}>×</button>
            </div>
            
            <div className="modal-content">
              {loadingDetails ? (
                <div className="modal-loading">Loading candidate details...</div>
              ) : formError ? (
                <div className="modal-error">{formError}</div>
              ) : candidateDetails ? (
                <div className="candidate-details">
                  <div className="detail-group">
                    <h4>Node Information</h4>
                    <div className="detail-row">
                      <span className="detail-label">UUID:</span>
                      <span className="detail-value">{candidateDetails.node_id.uuid}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">Name:</span>
                      <span className="detail-value">{candidateDetails.node_id.name}</span>
                    </div>
                  </div>
                  
                  <div className="detail-group">
                    <h4>Administrator Information</h4>
                    <div className="detail-row">
                      <span className="detail-label">Admin UUID:</span>
                      <span className="detail-value">{candidateDetails.node_admin_on_candidate.admin_uuid}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">Admin Name:</span>
                      <span className="detail-value">{candidateDetails.node_admin_on_candidate.name}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">Contact Info:</span>
                      <span className="detail-value">
                        {candidateDetails.node_admin_on_candidate.contact_info || 'Not provided'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="detail-group">
                    <h4>Request Information</h4>
                    <div className="detail-row">
                      <span className="detail-label">Created At:</span>
                      <span className="detail-value">{formatDate(candidateDetails.created_at)}</span>
                    </div>
                  </div>
                  
                  <div className="comment-section">
                    <label htmlFor="comment">Comment (required):</label>
                    <textarea 
                      id="comment"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Enter your approval or rejection reason"
                      className={!comment.trim() && formError ? 'error' : ''}
                    />
                    {!comment.trim() && formError && (
                      <div className="field-error">Comment is required</div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="modal-error">Failed to load candidate details</div>
              )}
            </div>
            
            <div className="modal-footer">
              <button 
                className="cancel-button"
                onClick={handleCloseModal}
                disabled={submitting}
              >
                Cancel
              </button>
              <button 
                className="reject-button"
                onClick={() => handleSubmitApproval(false)}
                disabled={!candidateDetails || submitting || !comment.trim()}
              >
                {submitting ? 'Rejecting...' : 'Reject'}
              </button>
              <button 
                className="approve-button"
                onClick={() => handleSubmitApproval(true)}
                disabled={!candidateDetails || submitting || !comment.trim()}
              >
                {submitting ? 'Approving...' : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NodeDashboard;