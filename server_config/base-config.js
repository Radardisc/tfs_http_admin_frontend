// src/config/base-config.js
const config = {
 
    // API endpoints - common across all environments
    endpoints: {
      joinRequestStatus: 'transactions/join_grid/v0_1_0/join_request_status',
      joinRequest: 'transactions/join_grid/v0_1_0/start_join_grid_process',
      getCandidateApplication: 'transactions/join_grid/v0_1_0/get_candidate_node_application',
      submitApprovalResult: 'transactions/join_grid/v0_1_0/approval_result'
    },
    
    uiBasePath: '/static/private'

};
  
