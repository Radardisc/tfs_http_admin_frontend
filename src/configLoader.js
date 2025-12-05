// src/config/configLoader.js
const SELECTED_NODE_KEY = 'tfs_selected_node';

let cachedNodes = null;
let cachedConfig = null;
let selectedNode = null;
let nodesPromise = null;
let configPromise = null;

// Fetch the list of available nodes
async function fetchNodes() {
  try {
    const response = await fetch('/tfs_http_nodes.json');

    if (!response.ok) {
      throw new Error(`Failed to load nodes: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.nodes || [];
  } catch (error) {
    console.error('Nodes loading error:', error);
    return [];
  }
}

// Fetch config for a specific node
async function fetchNodeConfig(node) {
  try {
    const response = await fetch(node.ui_config_url);

    if (!response.ok) {
      throw new Error(`Failed to load config from ${node.ui_config_url}: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Node config loading error:', error);
    // Return default fallback config
    return {
      mode: 'development',
      apiUrl: '/api',
      displayName: node.name || 'Unknown Node'
    };
  }
}

// Get the list of available nodes
export function getNodes() {
  // If we already have nodes cached, return them immediately
  if (cachedNodes) {
    return Promise.resolve(cachedNodes);
  }

  // If a request is already in progress, return that promise
  if (nodesPromise) {
    return nodesPromise;
  }

  // Otherwise, fetch the nodes and cache them
  nodesPromise = fetchNodes().then(nodes => {
    cachedNodes = nodes;
    nodesPromise = null;
    return nodes;
  });

  return nodesPromise;
}

// Select a node and load its config
export async function selectNode(node) {
  selectedNode = node;
  cachedConfig = null; // Clear cached config

  // Persist selected node to localStorage
  try {
    localStorage.setItem(SELECTED_NODE_KEY, JSON.stringify(node));
  } catch (error) {
    console.error('Failed to save selected node to localStorage:', error);
  }

  const loadedConfig = await fetchNodeConfig(node);
  cachedConfig = loadedConfig;

  // Update the exported config variable
  config = loadedConfig;

  return loadedConfig;
}

// Get the currently selected node
export function getSelectedNode() {
  return selectedNode;
}

// Clear the selected node (e.g., for logout or switching nodes)
export function clearSelectedNode() {
  selectedNode = null;
  cachedConfig = null;
  config = null;

  try {
    localStorage.removeItem(SELECTED_NODE_KEY);
  } catch (error) {
    console.error('Failed to clear selected node from localStorage:', error);
  }
}

// Get the current config (requires a node to be selected first)
export function getConfig() {
  // If we already have the config cached, return it immediately
  if (cachedConfig) {
    return Promise.resolve(cachedConfig);
  }

  // If a request is already in progress, return that promise
  if (configPromise) {
    return configPromise;
  }

  // If no node is selected yet, return a promise that will resolve when one is selected
  if (!selectedNode) {
    return Promise.reject(new Error('No node selected. Please select a node first.'));
  }

  // Otherwise, fetch the config and cache it
  configPromise = fetchNodeConfig(selectedNode).then(config => {
    cachedConfig = config;
    configPromise = null;
    return config;
  });

  return configPromise;
}

// For components that can handle async loading
export function useConfig() {
  const [config, setConfig] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    getConfig()
      .then(loadedConfig => {
        setConfig(loadedConfig);
        setLoading(false);
      })
      .catch(err => {
        setError(err);
        setLoading(false);
      });
  }, []);

  return { config, loading, error };
}

// For direct imports in files
// This will be undefined on first access but will update once a node is selected
export let config = null;

// Load selected node from localStorage on module load
try {
  const savedNode = localStorage.getItem(SELECTED_NODE_KEY);
  if (savedNode) {
    selectedNode = JSON.parse(savedNode);
    // Automatically load config for the saved node
    fetchNodeConfig(selectedNode).then(loadedConfig => {
      cachedConfig = loadedConfig;
      config = loadedConfig;
    }).catch(error => {
      console.error('Failed to load config for saved node:', error);
      // Clear invalid saved node
      selectedNode = null;
      localStorage.removeItem(SELECTED_NODE_KEY);
    });
  }
} catch (error) {
  console.error('Failed to load selected node from localStorage:', error);
}