import { settings } from './settings';
import mockResponses from './mockResponses';
import path from 'path';
import fs from 'fs';

function maybe_serve_config_js(req, res){
  if (req.url.endsWith('config.js')) {
    // Always read the base config first
    console.log("Handling APP: Get config.js ")
    merge_config_js_from_settings(req, res);
    return true;
  }

  return false;
}

function handleAppDomainRequests(req, res, next) {


    console.log(`Handling APP : ${settings.viteMode}`)


    if (settings.viteMode === 'development'){
      const cookies = req.headers.cookie || '';
      if (!cookies.includes('dev_auth_injected=true')) {
        if (req.url.startsWith('/api/') || req.url.endsWith('.js') || req.url.endsWith('.css')) {
          // Skip API requests and assets
          return next();
        }

        set_dev_auth_tokens(req, res);

        return;
      }

    }

    //maybe_serve_config_js(req, res);

    // Handle token validation requests
    if (req.url === '/api/validate-token') {
       // Get token from request
       console.log("Handling APP: Validate token")
       validate_token(req, res);
       return;
    }

    if (settings.viteMode === 'development' && req.url.startsWith('/tfs/')) {
      console.log("Handling APP: Mock  response ")
      process_mock_response(req, res);
      return;
    }

    if (req.url === '/login.html') {
      handleLoginPage(req, res);
      return;
  }

  return next();
}

function set_dev_auth_tokens(req, res){
  res.setHeader('Content-Type', 'text/html');
    res.end(`
      <!DOCTYPE html>
      <html>
        <head><title>Dev Auth Setup</title></head>
        <body>
          <h2>Setting up development authentication...</h2>
          <script>
            // Create mock auth data
            const mockToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkRldiBVc2VyIiwicm9sZXMiOlsidXNlciIsImFkbWluIl0sImlhdCI6MTY0MDk5MTY3NCwiZXhwIjoyNjQwOTk1Mjc0fQ.a9ac05033dfe98a37cc72432bce6ff3af9116958bf0fcc7a103a8ee61f484d57";
            const mockUser = {
              sub: "1234567890",
              name: "Dev User",
              roles: ["user", "admin"],
              email: "dev@example.com"
            };
            
            // Store in localStorage
            localStorage.setItem('auth_token', mockToken);
            localStorage.setItem('user_info', JSON.stringify(mockUser));
            
            // Set a cookie so the server knows we've been set up
            document.cookie = "dev_auth_injected=true; path=/";
            
            // Redirect to the original URL
            window.location.href = "${req.url}";
          </script>
        </body>
      </html>
    `);
    return;

}

function handleLoginPage(req, res) {
  const redirectUri = `http://${settings.appDomain}:${settings.serverPort}/`;
  const state = Math.random().toString(36).substring(2, 15);
  const nonce = Math.random().toString(36).substring(2, 15);
  
  const authUrl = `http://${settings.authDomain}:${settings.serverPort}/auth/realms/${settings.realm}/protocol/openid-connect/auth?client_id=${settings.clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&state=${state}&nonce=${nonce}`;
  
  res.setHeader('Content-Type', 'text/html');
    res.end(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Redirecting to login...</title>
        </head>
        <body>
          <h2>Redirecting to authentication server...</h2>
          <p>Click <a href="${authUrl}" id="redirect-link">here</a> if you're not redirected automatically.</p>
          <script>
            // Redirect after a short delay (helps with browser security policies)
            setTimeout(function() {
              window.location.href = "${authUrl}";
            }, 100);
          </script>
        </body>
      </html>
    `);
}


function process_mock_response(req, res){

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    // Handle preflight requests
    if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.end();
        return;
    }
    
    // Extract the API endpoint from the URL (remove /tfs/ prefix)
    const endpoint = req.url.substring(5); // Remove '/tfs/'
    console.log("Serving mock response for ", endpoint)
    // Get request body if this is a POST/PUT request
    if (['POST', 'PUT'].includes(req.method)) {
    let body = '';
    
    req.on('data', chunk => {
        body += chunk.toString();
    });
    
    req.on('end', () => {
        try {
        // Get mock response
        const mockResponse = mockResponses.getMockResponse(endpoint, req.method, body);
        const stringify = JSON.stringify(mockResponse);

        res.setHeader('Content-Type', 'application/json');
        res.end(stringify);
        
        } catch (error) {
        console.error('Error generating mock response:', error);
        res.statusCode = 500;
        res.end(JSON.stringify({ error: 'Internal server error in mock handler' }));
        }
    });
    } else {
    // For GET/DELETE requests
    try {
        // Get mock response
        console.error('Generating mock response:', endpoint);
        const mockResponse = mockResponses.getMockResponse(endpoint, req.method);
        const stringify = JSON.stringify(mockResponse);
        
        res.setHeader('Content-Type', 'application/json');
        res.end(stringify);
        
    } catch (error) {
        console.error('Error generating mock response:', error);
        res.statusCode = 500;
        res.end(JSON.stringify({ error: 'Internal server error in mock handler' }));
    }
    }
    return;
}

function validate_token(req, res){
    const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.statusCode = 401;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Invalid token' }));
        return;
      }
      
      const token = authHeader.substring(7); // Remove 'Bearer ' prefix
      
      // Mock token validation logic
      try {
        // In a real scenario, you'd verify the JWT signature
        // For development, just check if it's properly formatted
        const tokenParts = token.split('.');
        if (tokenParts.length !== 3) {
          throw new Error('Invalid token format');
        }
        
        // Return success with token info
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ 
          valid: true,
          username: 'mockuser',
          roles: ['user', 'admin']
        }));
      } catch (error) {
        res.statusCode = 401;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: error.message }));
      }
}

function merge_config_js_from_settings(req, res){
    merge_config_js(settings.viteMode, settings.cfgDir, req, res)
}

function merge_config_js(mode, cfg_dir, req, res) {
  const baseConfigPath = path.resolve(__dirname, "..", cfg_dir + '/base-config.js');
  let baseConfigContent = '';
  
  if (fs.existsSync(baseConfigPath)) {
    baseConfigContent = fs.readFileSync(baseConfigPath, 'utf-8');
  } else {
    console.warn('Base config file not found:', baseConfigPath);
    res.statusCode = 404;
    res.end('// Base configuration file not found');
    return; // This return is here, but the function continues if you don't hit this case
  }
  
  // Try to read the environment-specific config
  const envConfigPath = path.resolve(__dirname,  "..", cfg_dir + `/${mode}-config.js`);
  let mergedConfigContent = baseConfigContent;
  
  if (fs.existsSync(envConfigPath)) {
    const envConfigContent = fs.readFileSync(envConfigPath, 'utf-8');
    
    // Extract both configs as JavaScript objects
    try {
      // Create a function that will extract the config object
      const extractConfig = (name, code) => {
        // Create a function that will execute the config file code and capture the config object
        const fn = new Function(name, `
          ${code}
          return config;
        `);
        return fn();
      };
      
      // Extract base and env configs
      const baseConfigObj = extractConfig("base", baseConfigContent);
      const envConfigObj = extractConfig("env", envConfigContent);
      
      // Merge the configs
      const mergedConfig = { ...baseConfigObj, ...envConfigObj };
      
      // Create the merged config file content
      mergedConfigContent = `var config = ${JSON.stringify(mergedConfig, null, 2)};`;
    } catch (error) {
      console.error('Error merging configs:', error);
      // In case of error, just concatenate them
      mergedConfigContent = `${baseConfigContent}\n\n${envConfigContent}`;
    }
  }
  
  // Always send the response at the end, only once
  //res.setHeader('Content-Type', 'application/javascript');
  res.handled = true
  res.end(mergedConfigContent);
}

export {
    handleAppDomainRequests,
    maybe_serve_config_js
}