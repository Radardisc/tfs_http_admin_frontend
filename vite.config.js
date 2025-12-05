// vite.config.js
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

// Import the mock response utility (we'll need to modify this slightly)

import { settings, updateSettings } from './dev_resources/settings';
import { handleAuthDomainRequests } from './dev_resources/auth.middleware';
import { handleAppDomainRequests, maybe_serve_config_js } from './dev_resources/app.middleware';



function setupServerConfig(mode, env) {
  // Basic server configuration
  const serverConfig = {
    cors: {
      origin: [
        'http://localhost:5173',
        'http://localhost:8080',
        'http://localhost:8081'
      ],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    },
    host: '0.0.0.0',
    port: env.VITE_DEV_SERVER_PORT || 5173,
    sourcemapIgnoreList: false,
  };

  // No proxy needed - frontend makes direct calls to Rust server using absolute URLs
  // from ui_config.json (e.g., "http://localhost:8081/tfs")
  // CORS is configured on the Rust server to allow requests from localhost:5173

  return serverConfig;
}

function get_base(mode, env){
  // For independently hosted frontend (dev, integration, multinode), always use "/"
  // Only use "/static/private" when building for the Rust server to serve
  if (mode === 'development' || mode === 'integration' || mode === 'multinode') {
    return "/"
  }

  // Production build served by Rust server
  return "/static/private"
}



export default defineConfig(({ command, mode }) => {

  // Load env file based on mode (.env, .env.development, .env.production, etc.)
  const env = loadEnv(mode, process.cwd(), '');
  const base_f =  get_base(mode, env);

  console.log("Starting in mode:", mode)
  console.log("Env:", env["VITE_APP_MODE"], "base", base_f)

  updateSettings({viteMode: env["VITE_APP_MODE"] || mode});

  
  return {
    base: base_f,
    esbuild: {
      sourcemap: true, // Ensure esbuild generates source maps
    },
    
    plugins: [
      react(),
      {
        name: 'config-server',
        configureServer(server) {

          server.middlewares.use((req,res, next) => {
            if( req.url == "/favicon.ico") {
              res.statusCode = 204; // No Content
              res.end();
              return;
            }
 
            next();
          });

          // Add static file serving for integration mode
          if (mode === 'integration') {
            server.middlewares.use('/static/private', (req, res, next) => {

              if(maybe_serve_config_js(req, res)) {
                return
              }

              next();
            });
          }

          server.middlewares.use(handleAuthDomainRequests);
          
          // Register app middleware
          server.middlewares.use(handleAppDomainRequests);

        }
      },
      {
        name: 'request-logger',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if( res.statusCode != 200 ) {
              console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
              console.log(`  Host: ${req.headers.host}`);
              console.log(`  User-Agent: ${req.headers['user-agent']?.substring(0, 50)}...`);
              
              console.log(`  Status: ${res.statusCode}`);
            }
            next();
          });
        }
      }
    ],
    
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    
    // Configure environment-specific build options
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: false, // Disable sourcemaps to avoid DevTools issues
      minify: 'esbuild', // Use esbuild for minification
      rollupOptions: {
        output: {
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]'
        }
      }
    },

    optimizeDeps: {
      esbuildOptions: {
        sourcemap: true
      }
    },

    server: setupServerConfig(mode, env)
    
  };
});