// src/config/utils.js

/**

  
  /**
   * Load a file based on current configuration
   * @param {string} fileCategory - Category from config.files
   * @param {string} filename - Name of file to load
   * @returns {Promise<any>} - The loaded file content
   */
  export async function loadConfigFile(fileCategory, filename) {
    const config = await import('./index').then(module => module.default);
    
    if (!config.files[fileCategory]) {
      throw new Error(`File category '${fileCategory}' not defined in configuration`);
    }
    
    const filePath = `${config.files[fileCategory]}/${filename}`;
    
    try {
      // For browser environments using Vite
      if (import.meta.env) {
        // Use dynamic import for browser environments
        const module = await import(/* @vite-ignore */ filePath);
        return module.default || module;
      } 
      // Node.js environment (SSR or build tools)
      else {
        // Use require for Node environments
        return require(filePath);
      }
    } catch (error) {
      console.error(`Failed to load file: ${filePath}`, error);
      throw new Error(`Failed to load configuration file: ${filename} from ${fileCategory}`);
    }
  }