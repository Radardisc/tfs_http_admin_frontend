import React, { useState, useEffect } from 'react';
import NodeSelector from './NodeSelector';
import { getSelectedNode, getConfig } from '../configLoader';

/**
 * NodeGuard ensures a node is selected and its config is loaded
 * before rendering child components.
 */
const NodeGuard = ({ children }) => {
  const [nodeSelected, setNodeSelected] = useState(false);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkNodeSelection();
  }, []);

  const checkNodeSelection = async () => {
    try {
      const node = getSelectedNode();

      if (node) {
        // Node is selected, try to get the config
        const loadedConfig = await getConfig();
        setConfig(loadedConfig);
        setNodeSelected(true);
      } else {
        // No node selected
        setNodeSelected(false);
      }
    } catch (error) {
      console.error('Error checking node selection:', error);
      setNodeSelected(false);
    } finally {
      setLoading(false);
    }
  };

  const handleNodeSelected = async (node) => {
    console.log('Node selected:', node.name);

    // Get the config that was just loaded by selectNode
    try {
      const loadedConfig = await getConfig();
      setConfig(loadedConfig);
      setNodeSelected(true);
    } catch (error) {
      console.error('Error loading config after node selection:', error);
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loadingText}>Initializing...</div>
      </div>
    );
  }

  // Show node selector if no node is selected
  if (!nodeSelected || !config) {
    return <NodeSelector onNodeSelected={handleNodeSelected} />;
  }

  // Node is selected and config is loaded, render children
  // We can pass config down via React context or let children use getConfig()
  return <>{children}</>;
};

const styles = {
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: '#f5f5f5'
  },
  loadingText: {
    fontSize: '18px',
    color: '#666'
  }
};

export default NodeGuard;
