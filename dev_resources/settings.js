export const settings = {
    serverPort: 5173,  // Default port
    authDomain: 'auth.localhost',
    appDomain: 'app.localhost',
    realm: 'dev-realm',
    clientId: 'your-client',
    viteMode: "development",
    cfgDir: "./server_config/"
    
  };
  
  // Function to update settings
  export function updateSettings(newSettings) {
    Object.assign(settings, newSettings);
  }