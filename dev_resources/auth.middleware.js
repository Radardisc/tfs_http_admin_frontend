import { settings } from './settings';
// Auth domain middleware handler
function handleAuthDomainRequests(req, res, next) {
    // Only handle requests to the auth domain
    if (req.headers.host !== `${settings.authDomain}:${settings.serverPort}`) {
        return next();
    }

    
    
    // Simulate Keycloak login endpoint
    let auth_path = `/auth/realms/${settings.realm}/protocol/openid-connect`;
    let expected_prefix = `${auth_path}/auth`
    let test_for_auth = req.url.startsWith(expected_prefix);

    if (test_for_auth) {

      console.log(`Handling AUTH : auth`)
      // Parse authentication request parameters
      const urlParams = new URLSearchParams(req.url.split('?')[1]);
      const clientId = urlParams.get('client_id');
      const redirectUri = urlParams.get('redirect_uri');
      const state = urlParams.get('state');
      
      // Serve a mock login page
      res.setHeader('Content-Type', 'text/html');
      res.end(`
        <html>
          <body>
            <h1>Mock Keycloak Login</h1>
            <form method="POST" action="${auth_path}/token">
              <input type="hidden" name="client_id" value="${clientId}" />
              <input type="hidden" name="redirect_uri" value="${redirectUri}" />
              <input type="hidden" name="state" value="${state}" />
              <input type="text" name="username" placeholder="Username" />
              <input type="password" name="password" placeholder="Password" />
              <button type="submit">Login</button>
            </form>
          </body>
        </html>
      `);
      return;
    } else if (req.url === `${auth_path}/token` && req.method === 'POST') {
      // Generate mock tokens

      console.log(`Handling AUTH : token`)
      const accessToken = generateMockJWT();
      const idToken = generateMockIdToken();
      const refreshToken = generateMockRefreshToken();
      
      // Get redirect URI from form data
      let body = '';
      req.on('data', chunk => { body += chunk.toString(); });
      req.on('end', () => {
        const formData = new URLSearchParams(body);
        const redirectUri = formData.get('redirect_uri');
        const state = formData.get('state');
        
        // Redirect back to application with tokens
        console.log( `login success: redirecting to ${redirectUri}`);
        res.statusCode = 302;
        res.setHeader('Location', `${redirectUri}#access_token=${accessToken}&id_token=${idToken}&state=${state}`);
        res.end();
      });
      return;
    } else {
      console.log(`Handling AUTH Failed`)
      console.log(`Handling AUTH : ${req.url}`)
      console.log(`Handling AUTH : ${expected_prefix}`)
    }
    

    next();
    
  }
  
  // App domain middleware handler

  
  
// Helper functions for token generation
function generateMockJWT() {
// Create a simple mock JWT
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({
        sub: '1234567890',
        name: 'Mock User',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
        roles: ['user', 'admin']
    }));
    const signature = btoa('mocksignature');

    return `${header}.${payload}.${signature}`;
}

function generateMockIdToken() {
    // Similar to JWT but with user identity information
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({
        sub: '1234567890',
        name: 'Mock User',
        email: 'mock@example.com',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600
    }));
    const signature = btoa('mocksignature');

    return `${header}.${payload}.${signature}`;
}

function generateMockRefreshToken() {
// Create a simple string for the refresh token
    return `mock-refresh-token-${Date.now()}`;
}

export {
    handleAuthDomainRequests
}