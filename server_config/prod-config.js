const config = {

    storageOption: 'cookie', // Use cookies for cross-port access
    cookieOptions: {
      domain: 'localhost', // Allow sharing across subdomains
      secure: true, // Allow HTTP for development
      sameSite: 'Lax'
    },
    
    isIntegration: true,
    apiUrl: "/tfs",
    backgroundRGB: '#f7b731',
    displayName: "",
    keycloakUrl: "http://localhost:8080/",
    authProvider: 'keycloak',
    realm: "tfs_user",
    clientId: "tfs_http_dev",
    ssoCheckPath : "http://localhost:8081/static/public/silent-check-sso.html",
    redirectUri : "http://localhost:8081/static/private/index.html",
  };
