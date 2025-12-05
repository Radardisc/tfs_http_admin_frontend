import { v4 as uuidv4 } from 'uuid';

// Load the config conditionally depending on environment
let config;


config = {
    mockData: {
      defaultConnectionStatus: 'New',
      responseDelay: 300
    },
    endpoints: {
      joinRequestStatus: 'transactions/join_grid/v0_1_0/join_request_status',
      joinRequest: 'transactions/join_grid/v0_1_0/start_join_grid_process',
      getCandidateApplication: 'transactions/join_grid/v0_1_0/get_candidate_node_application',
      submitApprovalResult: 'transactions/join_grid/v0_1_0/approval_result'
    }
  };


// Special UUID values that trigger specific states
const SPECIAL_UUIDS = {
  REJECT: 'reject',
  ACCEPT: 'accept',
  CLEAR: 'clear',
  PENDING: 'pending'
};

// Store for keeping mock state between requests
const mockState = {
  // Current connection status (New, JoinRequestSent, Rejected, Connected)
  connectionStatus: config.mockData.defaultConnectionStatus,
  
  // Mock data for when a join request has been sent
  joinRequest: {
    initialContactNode: null,
    requestedAt: null
  },
  
  // State machines list endpoint
  'state_machines/list': {
    GET: () => {
      // Return list of state machine types
      return [
        { name: 'node_join', version: '0.1.0' },
        { name: 'data_sync', version: '0.1.0' },
        { name: 'config_update', version: '0.1.0' },
        { name: 'health_check', version: '0.2.0' },
        { name: 'node_join', version: '0.2.0' },
        { name: 'data_sync', version: '0.2.0' }
      ];
    }
  },
  
  // Mock data for rejection state
  rejectionData: {
    reason: "Administrative rejection",
    rejectedAt: new Date().toISOString()
  }
};

// Set the state programmatically (useful for test controls)
export const setMockConnectionState = (status, data = {}) => {
  mockState.connectionStatus = status;
  
  if (status === 'JoinRequestSent' && data.initialContactNode) {
    mockState.joinRequest.initialContactNode = data.initialContactNode;
    mockState.joinRequest.requestedAt = data.requestedAt || new Date().toISOString();
  }
  
  if (status === 'Rejected' && data.reason) {
    mockState.rejectionData.reason = data.reason;
    mockState.rejectionData.rejectedAt = data.rejectedAt || new Date().toISOString();
  }
};

// Endpoint-specific mock responses
const mockResponseHandlers = {
  // Join request status endpoint
  [config.endpoints.joinRequestStatus]: {
    GET: () => {
      switch (mockState.connectionStatus) {
        case 'New':
          return {
            submitted: null,
            approval_result: null,
            initial_contact_node: null,
            is_connected: false
          };
          
        case 'JoinRequestSent':
          return {
            submitted: mockState.joinRequest.requestedAt,
            approval_result: null,
            initial_contact_node: mockState.joinRequest.initialContactNode,
            is_connected: false
          };
          
        case 'Rejected':
          return {
            submitted: null,
            approval_result: {
              reason: mockState.rejectionData.reason,
              rejected_at: mockState.rejectionData.rejectedAt
            },
            initial_contact_node: null,
            is_connected: false
          };
          
        case 'Connected':
          return {
            submitted: null,
            approval_result: null,
            initial_contact_node: null,
            is_connected: true
          };
          
        default:
          return {
            submitted: null,
            approval_result: null,
            initial_contact_node: null,
            is_connected: false
          };
      }
    }
  },
  
  // Join request submission endpoint
  [config.endpoints.joinRequest]: {
    POST: (body) => {
      const parsedBody = typeof body === 'string' ? JSON.parse(body) : body;
      
      // Check for special UUID values
      if (parsedBody && parsedBody.uuid) {
        const uuid = parsedBody.uuid.toLowerCase();
        console.log("Setting join request status: ", uuid)
        // Handle special UUID cases
        if (uuid === SPECIAL_UUIDS.REJECT) {
          // Set to rejected state
          mockState.connectionStatus = 'Rejected';
          mockState.rejectionData = {
            reason: "Administrative rejection due to special UUID",
            rejectedAt: new Date().toISOString()
          };
          
          return {
            success: true,
            message: "Node rejected as requested by special UUID",
            node_data: parsedBody,
            transaction_id: uuidv4()
          };
        }
        
        if (uuid === SPECIAL_UUIDS.ACCEPT) {
          // Set to connected state
          mockState.connectionStatus = 'Connected';
          
          return {
            success: true,
            message: "Node connected as requested by special UUID",
            node_data: parsedBody,
            transaction_id: uuidv4()
          };
        }
        
        if (uuid === SPECIAL_UUIDS.CLEAR) {
          // Reset to new state
          mockState.connectionStatus = 'New';
          mockState.joinRequest.initialContactNode = null;
          mockState.joinRequest.requestedAt = null;
          
          return {
            success: true,
            message: "State cleared as requested by special UUID",
            node_data: parsedBody,
            transaction_id: uuidv4()
          };
        }
        
        if (uuid === SPECIAL_UUIDS.PENDING) {
          // Set to pending state
          mockState.connectionStatus = 'JoinRequestSent';
          mockState.joinRequest.initialContactNode = {
            node_uuid: uuidv4(),
            name: "Mock Contact Node",
            address: "tcp://mock-contact-node:8080"
          };
          mockState.joinRequest.requestedAt = new Date().toISOString();
          
          return {
            success: true,
            message: "Node set to pending as requested by special UUID",
            node_data: parsedBody,
            transaction_id: uuidv4()
          };
        }
      }
      
      // Default behavior - Update the mock state to JoinRequestSent
      mockState.connectionStatus = 'JoinRequestSent';
      mockState.joinRequest.initialContactNode = {
        node_uuid: uuidv4(),
        name: "Mock Contact Node",
        address: "tcp://mock-contact-node:8080"
      };
      mockState.joinRequest.requestedAt = new Date().toISOString();
      
      // Return success response with the submitted node info
      return {
        success: true,
        message: "Join request submitted successfully",
        node_data: parsedBody,
        transaction_id: uuidv4()
      };
    }
  },
  
  // Node listing endpoint for active and candidate nodes
  'admin/nodes/list': {
    GET: (_, queryParams) => {
      // Extract the node_status parameter from the URL
      const urlParams = new URLSearchParams(queryParams);
      const nodeStatus = urlParams.get('node_status');
      
      // Mock data for nodes
      const mockNodes = {
        active: [
          { uuid: uuidv4(), name: "Primary Node" },
          { uuid: uuidv4(), name: "Secondary Node" },
          { uuid: uuidv4(), name: "Backup Node" }
        ],
        candidate: [
          { uuid: uuidv4(), name: "Candidate Node 1" },
          { uuid: uuidv4(), name: "Candidate Node 2" }
        ]
      };
      
      // Return the appropriate list based on the requested status
      if (nodeStatus === 'active') {
        return mockNodes.active;
      } else if (nodeStatus === 'candidate') {
        return mockNodes.candidate;
      } else {
        // Default to returning active nodes
        return mockNodes.active;
      }
    }
  },

  // Get candidate node application details
  [config.endpoints.getCandidateApplication]: {
    GET: (_, queryParams) => {
      // Extract the node_uuid parameter from the URL
      const urlParams = new URLSearchParams(queryParams);
      const nodeUuid = urlParams.get('node_uuid');
      
      // Create mock candidate details
      return {
        node_id: {
          uuid: nodeUuid || uuidv4(),
          name: "Candidate Node Application"
        },
        node_admin_on_candidate: {
          admin_uuid: uuidv4(),
          name: "Node Admin",
          contact_info: "admin@candidatenode.com"
        },
        created_at: new Date(Date.now() - 86400000).toISOString() // 1 day ago
      };
    }
  },

  // Submit approval result
  [config.endpoints.submitApprovalResult]: {
    POST: (body) => {
      const parsedBody = typeof body === 'string' ? JSON.parse(body) : body;
      
      // Log the approval decision
      console.log('Approval decision submitted:', parsedBody);
      
      // Return success response
      return {
        success: true,
        message: parsedBody.approval_result.approved 
          ? "Node approved successfully" 
          : "Node rejected successfully",
        transaction_id: uuidv4()
      };
    }
  },
  
  // List transactions endpoint
  'admin/transactions/list': {
    GET: (_, queryParams) => {
      // Extract the transaction_status parameter from the URL
      const urlParams = new URLSearchParams(queryParams);
      const transactionStatus = urlParams.get('transaction_status');
      
      // Generate a set of mock transactions based on status
      const count = 3 + Math.floor(Math.random() * 5); // 3-7 transactions
      const transactions = [];
      
      for (let i = 0; i < count; i++) {
        const now = new Date();
        const added = new Date(now.getTime() - Math.floor(Math.random() * 24 * 3600000));
        
        let confirmed = null;
        let completed = null;
        let resultCode = "Continue";
        
        // Set timestamps and result codes based on status
        if (transactionStatus === 'active' || transactionStatus === 'completed' || transactionStatus === 'failed') {
          confirmed = new Date(added.getTime() + 5000); // 5 seconds after added
          
          if (transactionStatus === 'completed') {
            completed = new Date(confirmed.getTime() + 10000); // 10 seconds after confirmed
            resultCode = "Completed";
          } else if (transactionStatus === 'failed') {
            completed = new Date(confirmed.getTime() + 10000); // 10 seconds after confirmed
            resultCode = "Abort";
          }
        }
        
        transactions.push({
          transaction_id: {
            transaction_uuid: uuidv4(),
            state_machine_type: {
              name: ["data_sync", "node_join", "config_update"][Math.floor(Math.random() * 3)],
              version: "0.1.0"
            }
          },
          this_node_role: Math.random() > 0.5 ? "initiator" : "participant",
          state_machine: JSON.stringify({
            current_state: transactionStatus,
            last_message: `Transaction ${transactionStatus === 'completed' ? 'completed successfully' : 
                         transactionStatus === 'failed' ? 'failed' : 'is in progress'}`,
            created_by: "admin"
          }),
          state_machine_result_code: resultCode,
          added: added.toISOString(),
          confirmed: confirmed ? confirmed.toISOString() : null,
          completed: completed ? completed.toISOString() : null
        });
      }
      
      return transactions;
    }
  }
};

// Fallback handler for unknown endpoints
const defaultMockHandler = () => ({
  error: "No mock handler defined for this endpoint",
  message: "This is a development mock response"
});

// Helper function to set state based on special UUID values
export const handleSpecialUuid = (uuid) => {
  if (!uuid) return false;
  
  const normalizedUuid = uuid.toLowerCase();
  
  switch (normalizedUuid) {
    case SPECIAL_UUIDS.REJECT:
      mockState.connectionStatus = 'Rejected';
      mockState.rejectionData = {
        reason: "Administrative rejection due to special UUID",
        rejectedAt: new Date().toISOString()
      };
      return true;
      
    case SPECIAL_UUIDS.ACCEPT:
      mockState.connectionStatus = 'Connected';
      return true;
      
    case SPECIAL_UUIDS.CLEAR:
      mockState.connectionStatus = 'New';
      mockState.joinRequest.initialContactNode = null;
      mockState.joinRequest.requestedAt = null;
      return true;
      
    case SPECIAL_UUIDS.PENDING:
      mockState.connectionStatus = 'JoinRequestSent';
      mockState.joinRequest.initialContactNode = {
        node_uuid: uuidv4(),
        name: "Mock Contact Node",
        address: "tcp://mock-contact-node:8080"
      };
      mockState.joinRequest.requestedAt = new Date().toISOString();
      return true;
      
    default:
      return false;
  }
};

// Main export - gets mock response for given endpoint and method
const getMockResponse = (endpoint, method = 'GET', body = null) => {
  // Parse endpoint to extract query parameters if present
  const [basePath, queryString] = endpoint.split('?');
  
  // Check if we have a handler for this endpoint's base path
  const endpointHandler = mockResponseHandlers[basePath];
  
  if (!endpointHandler) {
    console.warn(`No mock handler defined for endpoint: ${basePath}`);
    return defaultMockHandler();
  }
  
  // Check if we have a handler for this method
  const methodHandler = endpointHandler[method];
  
  if (!methodHandler) {
    console.warn(`No mock handler defined for method ${method} on endpoint: ${basePath}`);
    return defaultMockHandler();
  }
  
  // Call the handler with the request body and query parameters
  return methodHandler(body, queryString);
};

export default {
  getMockResponse,
  setMockConnectionState,
  getCurrentState: () => ({ ...mockState }),
  handleSpecialUuid,
  SPECIAL_UUIDS
};