import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/api';

export function useAuthedFetch() {
  const { idToken, refreshIdToken } = useAuth();

  return useCallback(
    async (path, options = {}, requireAuth = true) => {
      const url = `${API_BASE_URL}${path}`;
      const headers = { ...(options.headers || {}) };

      if (options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }

      let token = idToken;

      if (requireAuth) {
        if (!token) {
          token = await refreshIdToken();
        }
        if (!token) {
          throw new Error('Authentication required');
        }
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (requireAuth && response.status === 401) {
        const fresh = await refreshIdToken();
        if (fresh) {
          const retryHeaders = { ...headers, Authorization: `Bearer ${fresh}` };
          return fetch(url, {
            ...options,
            headers: retryHeaders,
          });
        }
      }

      return response;
    },
    [idToken, refreshIdToken]
  );
}




