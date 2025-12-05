import { config } from '../configLoader';
import { getToken, redirectToLogin } from './authService';



// Handles API requests based on current mode
export const fetchApi = async (endpoint, options = {}) => {
  const token = getToken();
  
  if (!token) {
    // Not authenticated, redirect to login
    redirectToLogin();
    throw new Error('Not authenticated');
  }

  
  // For integration and production modes, make real API calls
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    ...(options.headers || {})
  };
  
  const uri  = `${config.apiUrl}/${endpoint}`
  try {
    const response = await fetch(uri, {
      ...options,
      headers
    });
    
    if (response.status === 401) {
      // Token expired or invalid
      redirectToLogin();
      throw new Error('Authentication expired');
    }
    
    if (!response.ok) {
      const errorBody = await response.text();
      console.error('API Error:', {
        status: response.status,
        statusText: response.statusText,
        body: errorBody,
        url: uri,
        method: options.method || 'GET'
      });
      throw new Error(`API Error ${response.status}: ${errorBody}`);
    }
    
    return await response.json();
  } catch (error) {
    
    console.error('API request error:', error);
    throw error;
  }
};

// API methods for specific endpoints
export const getJoinRequestStatus = async () => {
  return fetchApi(config.endpoints.joinRequestStatus);
};

export const submitJoinRequest = async (nodeData) => {
  return fetchApi(config.endpoints.joinRequest, {
    method: 'POST',
    body: JSON.stringify(nodeData)
  });
};

// Helper to get the current authenticated user
export const getUser = () => {
  const userInfo = localStorage.getItem('user_info');
  return userInfo ? JSON.parse(userInfo) : null;
};