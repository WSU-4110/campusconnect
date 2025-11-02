import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuthedFetch } from './useAuthedFetch';

// Cache frequently-used category metadata
let CATEGORIES_CACHE = null;
let CATEGORIES_CACHE_AT = 0;
const CATEGORIES_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export function useCategories() {
  const authedFetch = useAuthedFetch();
  const now = Date.now();
  const hasFreshCache =
    CATEGORIES_CACHE && now - CATEGORIES_CACHE_AT < CATEGORIES_CACHE_TTL;

  const [categories, setCategories] = useState(hasFreshCache ? CATEGORIES_CACHE : []);
  const [loading, setLoading] = useState(!hasFreshCache);
  const [error, setError] = useState('');

  const fetchCategories = useCallback(
    async (forceRefresh = false) => {
      const currentTime = Date.now();
      if (
        !forceRefresh &&
        CATEGORIES_CACHE &&
        currentTime - CATEGORIES_CACHE_AT < CATEGORIES_CACHE_TTL
      ) {
        return CATEGORIES_CACHE;
      }

      const response = await authedFetch('/categories.php', {}, false);
      const data = await response.json();

      if (!response.ok || data.success === false) {
        const reason = data.error || 'Failed to load categories';
        throw new Error(reason);
      }

      const payload = Array.isArray(data.data) ? data.data : [];
      CATEGORIES_CACHE = payload;
      CATEGORIES_CACHE_AT = Date.now();
      return payload;
    },
    [authedFetch]
  );

  useEffect(() => {
    let active = true;

    // Always attempt to load categories if we don't have them or cache is stale
    fetchCategories(false)
      .then((payload) => {
        if (!active) return;
        setCategories(payload);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to load categories:', err);
        if (err.isConnectionError) {
          setError('Backend server is not running. Please start the API server at http://localhost:8080');
        } else {
          setError('Unable to load categories right now.');
        }
        setCategories([]);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchCategories]);

  const refreshCategories = useCallback(
    async (forceNetwork = false) => {
      try {
        setLoading(true);
        const payload = await fetchCategories(forceNetwork);
        setCategories(payload);
        setError('');
        return payload;
      } catch (err) {
        console.error('Failed to refresh categories:', err);
        if (err.isConnectionError) {
          setError('Backend server is not running. Please start the API server at http://localhost:8080');
        } else {
          setError('Unable to load categories right now.');
        }
        setCategories([]);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [fetchCategories]
  );

  return useMemo(
    () => ({
      categories,
      categoriesLoading: loading,
      categoriesError: error,
      refreshCategories,
    }),
    [categories, error, loading, refreshCategories]
  );
}
