// build-utils.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function mergeConfigForMode(mode) {
  const baseConfigPath = path.resolve(__dirname, './server_config/base-config.js');
  const envConfigPath = path.resolve(__dirname, `./server_config/${mode}-config.js`);
  const outputPath = path.resolve(__dirname, './public/config.js');
  
  // Ensure public directory exists
  const publicDir = path.dirname(outputPath);
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }
  
  let baseConfigContent = '';
  
  // Read base config
  if (fs.existsSync(baseConfigPath)) {
    baseConfigContent = fs.readFileSync(baseConfigPath, 'utf-8');
    console.log(`✓ Loaded base config from: ${baseConfigPath}`);
  } else {
    console.error(`✗ Base config file not found: ${baseConfigPath}`);
    throw new Error('Base configuration file not found');
  }
  
  let mergedConfigContent = baseConfigContent;
  
  // Try to read the environment-specific config
  if (fs.existsSync(envConfigPath)) {
    const envConfigContent = fs.readFileSync(envConfigPath, 'utf-8');
    console.log(`✓ Loaded ${mode} config from: ${envConfigPath}`);
    
    // Extract both configs as JavaScript objects and merge them
    try {
      // Create a function that will extract the config object from the file content
      const extractConfig = (name, code) => {
        // Remove any existing variable declarations and just get the object
        const configMatch = code.match(/const\s+config\s*=\s*({[\s\S]*?});/);
        if (!configMatch) {
          throw new Error(`Could not find config object in ${name} config`);
        }
        
        // Parse the config object
        const configObjectString = configMatch[1];
        // Use Function constructor to safely evaluate the object
        const fn = new Function(`return ${configObjectString}`);
        return fn();
      };
      
      // Extract base and env configs
      const baseConfigObj = extractConfig("base", baseConfigContent);
      const envConfigObj = extractConfig("env", envConfigContent);
      
      // Deep merge the configs (env config overrides base config)
      const mergedConfig = deepMerge(baseConfigObj, envConfigObj);
      
      // Create the merged config file content
      mergedConfigContent = `const config = ${JSON.stringify(mergedConfig, null, 2)};`;
      
      console.log(`✓ Successfully merged base and ${mode} configurations`);
    } catch (error) {
      console.error('Error merging configs:', error);
      console.log('Falling back to concatenation method...');
      
      // Fallback: just concatenate them (less robust but should work)
      mergedConfigContent = `${baseConfigContent}\n\n// Environment-specific overrides\n${envConfigContent}`;
    }
  } else {
    console.log(`⚠ Environment config not found: ${envConfigPath}`);
    console.log(`Using base config only for ${mode} mode`);
  }
  
  // Write the merged config to the output file
  fs.writeFileSync(outputPath, mergedConfigContent, 'utf-8');
  console.log(`✓ Config written to: ${outputPath}`);
  console.log(`✓ Build complete for ${mode} mode`);
}

// Deep merge utility function
function deepMerge(target, source) {
  const result = { ...target };
  
  for (const key in source) {
    if (source.hasOwnProperty(key)) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        // If both target and source have the same key and both are objects, merge them
        if (result[key] && typeof result[key] === 'object' && !Array.isArray(result[key])) {
          result[key] = deepMerge(result[key], source[key]);
        } else {
          result[key] = source[key];
        }
      } else {
        // For primitive values and arrays, source overwrites target
        result[key] = source[key];
      }
    }
  }
  
  return result;
}

// Main execution
const mode = process.argv[2] || 'production';
console.log(`Building configuration for ${mode} mode...`);

try {
  mergeConfigForMode(mode);
} catch (error) {
  console.error('Build failed:', error.message);
  process.exit(1);
}