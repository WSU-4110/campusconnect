// Lightweight client-side cache for listings to reduce refetch delays
let LISTINGS_CACHE = null;
let LISTINGS_CACHE_AT = 0;

export function getListingsCache() {
  return LISTINGS_CACHE;
}

export function setListingsCache(listings) {
  LISTINGS_CACHE = listings;
  LISTINGS_CACHE_AT = Date.now();
}

export function clearListingsCache() {
  LISTINGS_CACHE = null;
  LISTINGS_CACHE_AT = 0;
}

export function isListingsCacheValid(ttl = 30000) {
  const now = Date.now();
  return LISTINGS_CACHE !== null && (now - LISTINGS_CACHE_AT < ttl);
}

export function createDefaultFilters() {
  return {
    q: '',
    campus: '',
    minPrice: '',
    maxPrice: '',
    category: '',
  };
}

export function normalizeListingImages(listingsArray) {
  if (!Array.isArray(listingsArray)) {
    return [];
  }

  return listingsArray.map((item) => ({
    ...item,
    images: Array.isArray(item.images) ? item.images : [],
    category_id:
      item.category_id !== undefined && item.category_id !== null
        ? String(item.category_id)
        : '',
    category_name: item.category_name || '',
    category_slug: item.category_slug || '',
  }));
}

export function sanitizeFileName(name) {
  return name.replace(/[^a-z0-9.\-_]+/gi, '_');
}
