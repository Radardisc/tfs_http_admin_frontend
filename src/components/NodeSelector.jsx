import React, { useState, useEffect } from 'react';
import { getNodes, selectNode } from '../configLoader';

const NodeSelector = ({ onNodeSelected }) => {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [loadingNodeId, setLoadingNodeId] = useState(null);

  useEffect(() => {
    loadNodes();
  }, []);

  const loadNodes = async () => {
    try {
      setLoading(true);
      const nodeList = await getNodes();
      setNodes(nodeList);
      setError(null);
    } catch (err) {
      console.error('Failed to load nodes:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNodeSelect = async (node) => {
    try {
      setLoadingNodeId(node.name);
      const config = await selectNode(node);
      setSelectedNodeId(node.name);

      // Notify parent component that a node was selected
      if (onNodeSelected) {
        onNodeSelected(node, config);
      }
    } catch (err) {
      console.error('Failed to select node:', err);
      setError(err.message);
    } finally {
      setLoadingNodeId(null);
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <h2 style={styles.title}>Loading available nodes...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <h2 style={styles.title}>Error loading nodes</h2>
        <p style={styles.error}>{error}</p>
        <button style={styles.retryButton} onClick={loadNodes}>
          Retry
        </button>
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      <div style={styles.container}>
        <h2 style={styles.title}>No nodes available</h2>
        <p style={styles.description}>
          No TFS HTTP nodes are configured. Please check your configuration.
        </p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Select a Node</h2>
      <p style={styles.description}>
        Choose a TFS HTTP node to connect to:
      </p>
      <div style={styles.buttonContainer}>
        {nodes.map((node) => (
          <button
            key={node.name}
            style={{
              ...styles.nodeButton,
              ...(selectedNodeId === node.name ? styles.nodeButtonSelected : {}),
              ...(loadingNodeId === node.name ? styles.nodeButtonLoading : {})
            }}
            onClick={() => handleNodeSelect(node)}
            disabled={loadingNodeId !== null}
          >
            <div style={styles.nodeName}>{node.name}</div>
            {loadingNodeId === node.name && (
              <div style={styles.loadingText}>Connecting...</div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '20px',
    backgroundColor: '#f5f5f5'
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    marginBottom: '12px',
    color: '#333'
  },
  description: {
    fontSize: '16px',
    color: '#666',
    marginBottom: '32px',
    textAlign: 'center'
  },
  buttonContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    width: '100%',
    maxWidth: '400px'
  },
  nodeButton: {
    padding: '20px 32px',
    fontSize: '18px',
    fontWeight: '500',
    color: '#fff',
    backgroundColor: '#2196F3',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px'
  },
  nodeButtonSelected: {
    backgroundColor: '#4CAF50'
  },
  nodeButtonLoading: {
    backgroundColor: '#FF9800',
    cursor: 'not-allowed'
  },
  nodeName: {
    fontSize: '18px',
    fontWeight: '600'
  },
  loadingText: {
    fontSize: '14px',
    fontWeight: '400',
    opacity: 0.9
  },
  error: {
    color: '#f44336',
    marginBottom: '16px',
    textAlign: 'center'
  },
  retryButton: {
    padding: '12px 24px',
    fontSize: '16px',
    color: '#fff',
    backgroundColor: '#2196F3',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer'
  }
};

export default NodeSelector;