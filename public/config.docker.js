const config = {
  "endpoints": {
    "joinRequestStatus": "transactions/join_grid/v0_1_0/join_request_status",
    "joinRequest": "transactions/join_grid/v0_1_0/start_join_grid_process",
    "getCandidateApplication": "transactions/join_grid/v0_1_0/get_candidate_node_application",
    "submitApprovalResult": "transactions/join_grid/v0_1_0/approval_result"
  },
  "uiBasePath": "/static/private",
  "storageOption": "cookie",
  "cookieOptions": {
    "domain": "localhost",
    "secure": false,
    "sameSite": "Lax"
  },
  "isIntegration": true,
  "apiUrl": "http://localhost:10001/tfs",
  "backgroundRGB": "#f7b731",
  "displayName": "Docker Node",
  "keycloakUrl": "http://localhost:8080/",
  "authProvider": "keycloak",
  "realm": "tfs_http_admin",
  "clientId": "tfs_http_admin_client",
  "ssoCheckPath": "http://localhost:3000/silent-check-sso.html",
  "redirectUri": "http://localhost:3000/"
};
