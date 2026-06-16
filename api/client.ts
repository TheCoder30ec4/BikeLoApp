import * as SecureStore from 'expo-secure-store';

export const API_URL = 'https://backend.bike-lo.com';

export const getAccessToken = async () => {
  try {
    return await SecureStore.getItemAsync('access_token');
  } catch (e) {
    return null;
  }
};

export const setTokens = async (accessToken: string, refreshToken: string) => {
  try {
    await SecureStore.setItemAsync('access_token', accessToken);
    await SecureStore.setItemAsync('refresh_token', refreshToken);
  } catch (e) {
    console.error('Failed to set secure store items');
  }
};

export const clearTokens = async () => {
  try {
    await SecureStore.deleteItemAsync('access_token');
    await SecureStore.deleteItemAsync('refresh_token');
  } catch (e) {
    console.error('Failed to clear secure store items');
  }
};

export const apiClient = async (endpoint: string, options: RequestInit = {}) => {
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  // Natively check for FormData in React Native to prevent false negatives from instanceof edge cases
  const isFormData = options.body && (options.body as any)._parts || (options.body && options.body.constructor && options.body.constructor.name === 'FormData');
  
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  // Merge provided custom headers
  if (options.headers) {
    Object.assign(headers, options.headers);
  }

  let response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Handle 401 intercept logic for specific endpoints logic if necessary
  if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
    const refreshToken = await SecureStore.getItemAsync('refresh_token');
    if (refreshToken) {
      try {
        const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken })
        });

        if (refreshRes.ok) {
          const newTokens = await refreshRes.json();
          if (newTokens.access_token) {
            await setTokens(newTokens.access_token, newTokens.refresh_token || refreshToken);
            
            // Re-throw
            headers['Authorization'] = `Bearer ${newTokens.access_token}`;
            response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
          }
        } else {
            // refresh failed, emit event or handle state
        }
      } catch (error) {
        console.error('Refresh token mechanics failed', error);
      }
    }
  }

  return response;
};

// Convenience wrapper for cleaner API calls
const api = {
  get: async (endpoint: string, options?: RequestInit) => {
    const res = await apiClient(endpoint, { ...options, method: 'GET' });
    if (!res.ok) throw res;
    const data = await res.json();
    return { data, status: res.status };
  },
  post: async (endpoint: string, data?: any, options?: RequestInit) => {
    const res = await apiClient(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok) throw res;
    const result = await res.json();
    return { data: result, status: res.status };
  },
  postForm: async (endpoint: string, formData: FormData, options?: RequestInit) => {
    const res = await apiClient(endpoint, {
      ...options,
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw res;
    const result = await res.json();
    return { data: result, status: res.status };
  },
  put: async (endpoint: string, data?: any, options?: RequestInit) => {
    const res = await apiClient(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!res.ok) throw res;
    const result = await res.json();
    return { data: result, status: res.status };
  },
  putForm: async (endpoint: string, formData: FormData, options?: RequestInit) => {
    const res = await apiClient(endpoint, {
      ...options,
      method: 'PUT',
      body: formData,
    });
    if (!res.ok) throw res;
    const result = await res.json();
    return { data: result, status: res.status };
  },
  delete: async (endpoint: string, options?: RequestInit) => {
    const res = await apiClient(endpoint, { ...options, method: 'DELETE' });
    if (!res.ok) throw res;
    return { status: res.status };
  },
};

export default api;
