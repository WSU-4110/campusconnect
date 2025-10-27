import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useParams,
  useNavigate,
  useLocation,
  Navigate,
} from 'react-router-dom';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { auth, storage } from './firebase';
import { useAuth } from './context/AuthContext';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/api';

// Lightweight client-side cache for listings to reduce refetch delays
let LISTINGS_CACHE = null;
let LISTINGS_CACHE_AT = 0;
const LISTINGS_CACHE_TTL = 30000; // 30s

// Cache frequently-used category metadata
let CATEGORIES_CACHE = null;
let CATEGORIES_CACHE_AT = 0;
const CATEGORIES_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const CAMPUS_OPTIONS = [
  'Main Campus',
  'North Campus',
  'South Campus',
  'East Campus',
  'West Campus',
];

function createDefaultFilters() {
  return {
    q: '',
    campus: '',
    minPrice: '',
    maxPrice: '',
    category: '',
  };
}

function normalizeListingImages(listingsArray) {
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

const MAX_IMAGES_PER_LISTING = 6;
const MAX_IMAGE_SIZE_MB = 5;

function sanitizeFileName(name) {
  return name.replace(/[^a-z0-9.\-_]+/gi, '_');
}

async function uploadListingImages(userId, files, onProgress) {
  if (!files || files.length === 0) {
    return [];
  }

  const uploadedUrls = [];
  const ownerFolder = userId || 'anonymous';

  try {
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      const safeName = sanitizeFileName(file.name || `image-${index}`);
      const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const storagePath = `listings/${ownerFolder}/${uniqueSuffix}-${safeName}`;

      const storageRef = ref(storage, storagePath);
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      uploadedUrls.push(url);

      if (typeof onProgress === 'function') {
        onProgress((index + 1) / files.length);
      }
    }
  } catch (error) {
    error.uploadedUrls = uploadedUrls;
    throw error;
  }

  return uploadedUrls;
}

async function deleteListingImages(urls) {
  if (!urls || urls.length === 0) {
    return;
  }

  await Promise.all(
    urls.map(async (imageUrl) => {
      try {
        const fileRef = ref(storage, imageUrl);
        await deleteObject(fileRef);
      } catch (err) {
        // Swallow deletion errors but log for debugging.
        console.warn('Failed to delete image from storage', imageUrl, err);
      }
    })
  );
}

function useAuthedFetch() {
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

function useCategories() {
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
    if (!loading) {
      return;
    }

    let active = true;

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
        setError('Unable to load categories right now.');
        setCategories([]);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchCategories, loading]);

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
        setError('Unable to load categories right now.');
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

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p style={{ padding: '20px' }}>Checking session…</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

function LogoutButton() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    try {
      setSigningOut(true);
      await signOut();
      LISTINGS_CACHE = null;
      LISTINGS_CACHE_AT = 0;
      navigate('/login', { replace: true });
    } catch (err) {
      console.error('Error signing out', err);
      setSigningOut(false);
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={signingOut}
      style={{
        backgroundColor: '#6c757d',
        color: 'white',
        padding: '12px 24px',
        borderRadius: '8px',
        border: 'none',
        fontWeight: 'bold',
        fontSize: '16px',
        cursor: signingOut ? 'not-allowed' : 'pointer',
      }}
    >
      {signingOut ? 'Signing out…' : 'Logout'}
    </button>
  );
}

function Listings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(() => createDefaultFilters());
  const [appliedFilters, setAppliedFilters] = useState(() => createDefaultFilters());
  const authedFetch = useAuthedFetch();
  const { categories, categoriesLoading, categoriesError, refreshCategories } = useCategories();

  const hasActiveFilters = useMemo(
    () => Object.values(appliedFilters).some((value) => value !== '' && value !== null),
    [appliedFilters]
  );

  const activeFilterDescriptions = useMemo(() => {
    const descriptions = [];

    if (appliedFilters.q) {
      descriptions.push(`matching “${appliedFilters.q}”`);
    }
    if (appliedFilters.campus) {
      descriptions.push(`in ${appliedFilters.campus}`);
    }
    if (appliedFilters.category) {
      const match = categories.find(
        (cat) => String(cat.id) === String(appliedFilters.category)
      );
      descriptions.push(match ? `category: ${match.name}` : 'with selected category');
    }
    const minPriceNumber =
      appliedFilters.minPrice !== '' ? parseFloat(appliedFilters.minPrice) : Number.NaN;
    if (!Number.isNaN(minPriceNumber)) {
      descriptions.push(`price ≥ $${minPriceNumber.toFixed(2)}`);
    }
    const maxPriceNumber =
      appliedFilters.maxPrice !== '' ? parseFloat(appliedFilters.maxPrice) : Number.NaN;
    if (!Number.isNaN(maxPriceNumber)) {
      descriptions.push(`price ≤ $${maxPriceNumber.toFixed(2)}`);
    }

    return descriptions;
  }, [appliedFilters, categories]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFilterSubmit = (event) => {
    event.preventDefault();
    let minPriceValue = filters.minPrice;
    let maxPriceValue = filters.maxPrice;

    if (
      minPriceValue &&
      maxPriceValue &&
      parseFloat(minPriceValue) > parseFloat(maxPriceValue)
    ) {
      [minPriceValue, maxPriceValue] = [maxPriceValue, minPriceValue];
    }

    setAppliedFilters({
      q: filters.q.trim(),
      campus: filters.campus,
      minPrice: minPriceValue,
      maxPrice: maxPriceValue,
      category: filters.category,
    });
    setFilters((prev) => ({
      ...prev,
      minPrice: minPriceValue,
      maxPrice: maxPriceValue,
    }));
    setError('');
    setLoading(true);
  };

  const handleFilterReset = () => {
    const reset = createDefaultFilters();
    setFilters(reset);
    setAppliedFilters(reset);
    LISTINGS_CACHE = null;
    LISTINGS_CACHE_AT = 0;
    setError('');
    setLoading(true);
  };

  useEffect(() => {
    let cancelled = false;
    const now = Date.now();
    const filtersActive = Object.values(appliedFilters).some(
      (value) => value !== '' && value !== null
    );

    async function loadListings() {
      try {
        if (!filtersActive && LISTINGS_CACHE && now - LISTINGS_CACHE_AT < LISTINGS_CACHE_TTL) {
          setListings(LISTINGS_CACHE);
          setError('');
          setLoading(false);
          return;
        }

        const params = new URLSearchParams();
        if (appliedFilters.q.trim()) {
          params.set('q', appliedFilters.q.trim());
        }
        if (appliedFilters.campus) {
          params.set('campus', appliedFilters.campus);
        }
        if (appliedFilters.minPrice) {
          params.set('minPrice', appliedFilters.minPrice);
        }
        if (appliedFilters.maxPrice) {
          params.set('maxPrice', appliedFilters.maxPrice);
        }
        if (appliedFilters.category) {
          params.set('category', appliedFilters.category);
        }

        const query = params.toString();
        const endpoint = `/listings.php${query ? `?${query}` : ''}`;

        const response = await authedFetch(endpoint, {}, false);
        const data = await response.json();
        if (!response.ok || data.success === false) {
          throw new Error(data.error || `Request failed with status ${response.status}`);
        }

        const rawItems = data.data || [];
        const items = normalizeListingImages(rawItems);

        if (!cancelled) {
          setListings(items);
          setError('');
          if (!filtersActive) {
            LISTINGS_CACHE = items;
            LISTINGS_CACHE_AT = Date.now();
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching listings:', err);
          setListings([]);
          setError('Unable to load listings right now. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadListings();
    return () => {
      cancelled = true;
    };
  }, [appliedFilters, authedFetch]);

  if (loading) return <h2 style={{ padding: '20px' }}>Loading...</h2>;

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <h1>CampusConnect Marketplace!</h1>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link
            to="/create"
            style={{
              backgroundColor: '#28a745',
              color: 'white',
              padding: '12px 24px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: 'bold',
              fontSize: '16px',
            }}
          >
            + Create Listing
          </Link>
          <Link
            to="/manage"
            style={{
              backgroundColor: '#007bff',
              color: 'white',
              padding: '12px 24px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: 'bold',
              fontSize: '16px',
            }}
          >
            Manage Listings
          </Link>
          <LogoutButton />
        </div>
      </div>

      <form
        onSubmit={handleFilterSubmit}
        onReset={handleFilterReset}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
          marginBottom: '20px',
          alignItems: 'end',
        }}
      >
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontWeight: 'bold' }}>Search</span>
          <input
            type="search"
            name="q"
            value={filters.q}
            onChange={handleFilterChange}
            placeholder="Keyword…"
            style={{
              padding: '10px',
              borderRadius: '6px',
              border: '1px solid #ccc',
              fontSize: '14px',
            }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontWeight: 'bold' }}>Campus</span>
          <select
            name="campus"
            value={filters.campus}
            onChange={handleFilterChange}
            style={{
              padding: '10px',
              borderRadius: '6px',
              border: '1px solid #ccc',
              fontSize: '14px',
            }}
          >
            <option value="">All locations</option>
            {CAMPUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontWeight: 'bold' }}>Category</span>
          <select
            name="category"
            value={filters.category}
            onChange={handleFilterChange}
            disabled={categoriesLoading && categories.length === 0}
            style={{
              padding: '10px',
              borderRadius: '6px',
              border: '1px solid #ccc',
              fontSize: '14px',
            }}
          >
            <option value="">
              {categoriesLoading && categories.length === 0 ? 'Loading categories…' : 'All categories'}
            </option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontWeight: 'bold' }}>Min Price</span>
          <input
            type="number"
            name="minPrice"
            min="0"
            step="0.01"
            value={filters.minPrice}
            onChange={handleFilterChange}
            placeholder="0.00"
            style={{
              padding: '10px',
              borderRadius: '6px',
              border: '1px solid #ccc',
              fontSize: '14px',
            }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontWeight: 'bold' }}>Max Price</span>
          <input
            type="number"
            name="maxPrice"
            min="0"
            step="0.01"
            value={filters.maxPrice}
            onChange={handleFilterChange}
            placeholder="Any"
            style={{
              padding: '10px',
              borderRadius: '6px',
              border: '1px solid #ccc',
              fontSize: '14px',
            }}
          />
        </label>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="submit"
            style={{
              flex: 1,
              backgroundColor: '#007bff',
              color: 'white',
              padding: '12px',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Apply Filters
          </button>
          <button
            type="reset"
            style={{
              flex: 1,
              backgroundColor: '#6c757d',
              color: 'white',
              padding: '12px',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Reset
          </button>
        </div>
      </form>

      {categoriesError && (
        <div
          style={{
            marginTop: '-8px',
            marginBottom: '12px',
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: '#fff4e6',
            color: '#92400e',
            fontSize: '14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>{categoriesError}</span>
          <button
            type="button"
            onClick={() => refreshCategories(true)}
            style={{
              border: 'none',
              backgroundColor: '#f97316',
              color: '#fff',
              padding: '6px 12px',
              borderRadius: '6px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {hasActiveFilters && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            backgroundColor: '#f1f5f9',
            borderRadius: '8px',
            fontSize: '14px',
            color: '#334155',
          }}
        >
          Showing {listings.length} result{listings.length === 1 ? '' : 's'}
          {activeFilterDescriptions.length > 0 ? ` (${activeFilterDescriptions.join(', ')})` : ''}
        </div>
      )}

      {error && (
        <div
          style={{
            backgroundColor: '#fde8e8',
            color: '#b91c1c',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          {error}
        </div>
      )}

      {listings.length === 0 ? (
        <p>No listings found.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px',
            marginTop: '20px',
          }}
        >
          {listings.map((item) => (
            <Link
              to={`/listing/${item.id}`}
              key={item.id}
              style={{
                border: '1px solid #ddd',
                borderRadius: '10px',
                padding: '15px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                backgroundColor: 'white',
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              {item.images && item.images.length > 0 && (
                <div
                  style={{
                    marginBottom: '10px',
                    height: '160px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    backgroundColor: '#f1f5f9',
                  }}
                >
                  <img
                    src={item.images[0]}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              )}
              {item.category_name && (
                <span
                  style={{
                    display: 'inline-block',
                    marginBottom: '8px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    backgroundColor: '#e0f2fe',
                    color: '#0369a1',
                    fontSize: '12px',
                    fontWeight: '600',
                  }}
                >
                  {item.category_name}
                </span>
              )}
              <h3 style={{ margin: '0 0 10px 0' }}>{item.title}</h3>
              <p style={{ fontWeight: 'bold', color: '#2c7' }}>
                {parseFloat(item.price) === 0 ? 'Free' : `$${item.price}`}
              </p>
              <p style={{ color: '#555', fontSize: '14px' }}>{item.description}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function CreateListing() {
  const navigate = useNavigate();
  const authedFetch = useAuthedFetch();
  const { categories, categoriesLoading, categoriesError, refreshCategories } = useCategories();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    campus_location: '',
    category_id: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [imageFiles, setImageFiles] = useState([]);
  const imageFilesRef = useRef([]);

  useEffect(() => {
    imageFilesRef.current = imageFiles;
  }, [imageFiles]);

  useEffect(() => {
    return () => {
      imageFilesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
      imageFilesRef.current = [];
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageSelect = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) {
      return;
    }

    const newEntries = [];
    let validationMessage = '';

    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        validationMessage = 'Only image files can be uploaded.';
        return;
      }

      if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
        validationMessage = `Each image must be ${MAX_IMAGE_SIZE_MB}MB or smaller.`;
        return;
      }

      if (imageFilesRef.current.length + newEntries.length >= MAX_IMAGES_PER_LISTING) {
        validationMessage = `You can upload up to ${MAX_IMAGES_PER_LISTING} images per listing.`;
        return;
      }

      newEntries.push({
        file,
        preview: URL.createObjectURL(file),
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
      });
    });

    if (validationMessage) {
      setImageError(validationMessage);
    } else {
      setImageError('');
    }

    if (newEntries.length > 0) {
      setImageFiles((prev) => {
        const next = [...prev, ...newEntries].slice(0, MAX_IMAGES_PER_LISTING);
        return next;
      });
    }

    event.target.value = '';
  };

  const handleRemoveImage = (imageId) => {
    setImageFiles((prev) => {
      const removed = prev.find((item) => item.id === imageId);
      if (removed) {
        URL.revokeObjectURL(removed.preview);
      }
      return prev.filter((item) => item.id !== imageId);
    });
    setImageError('');
  };

  const clearSelectedImages = useCallback(() => {
    imageFilesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
    imageFilesRef.current = [];
    setImageFiles([]);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setImageError('');
    setUploadProgress(0);

    if (!formData.category_id) {
      setSubmitting(false);
      setError('Please select a category for your listing.');
      return;
    }

    const submitData = {
      ...formData,
      price: formData.price === '' ? '0.00' : formData.price,
      category_id: parseInt(formData.category_id, 10),
    };

    const currentUser = auth.currentUser;
    const userId = currentUser ? currentUser.uid : '';

    let uploadedUrls = [];

    try {
      uploadedUrls = await uploadListingImages(
        userId,
        imageFilesRef.current.map((item) => item.file),
        (progress) => setUploadProgress(progress)
      );
    } catch (uploadErr) {
      const partialUploads = uploadErr.uploadedUrls || [];
      if (partialUploads.length > 0) {
        await deleteListingImages(partialUploads);
      }
      setSubmitting(false);
      setError(uploadErr.message ? `Image upload failed: ${uploadErr.message}` : 'Image upload failed.');
      return;
    }

    try {
      const response = await authedFetch(
        '/create_listing.php',
        {
          method: 'POST',
          body: JSON.stringify({
            ...submitData,
            images: uploadedUrls,
          }),
        },
        true
      );

      const data = await response.json();

      if (data.success) {
        alert('Listing created successfully!');
        LISTINGS_CACHE = null;
        LISTINGS_CACHE_AT = 0;
        clearSelectedImages();
        setFormData({
          title: '',
          description: '',
          price: '',
          campus_location: '',
          category_id: '',
        });
        navigate('/');
      } else {
        setError(data.error || 'Failed to create listing');
        if (uploadedUrls.length > 0) {
          await deleteListingImages(uploadedUrls);
        }
      }
    } catch (err) {
      setError('Error connecting to server: ' + err.message);
      if (uploadedUrls.length > 0) {
        await deleteListingImages(uploadedUrls);
      }
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  const submitLabel =
    submitting && imageFilesRef.current.length > 0 && uploadProgress > 0 && uploadProgress < 1
      ? `Uploading... ${Math.round(uploadProgress * 100)}%`
      : submitting
      ? 'Creating...'
      : 'Create Listing';

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '720px', margin: '0 auto' }}>
      <h1>Create a New Listing</h1>

      {error && (
        <div
          style={{
            backgroundColor: '#f8d7da',
            color: '#721c24',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Title *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Description *</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
            rows="4"
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
              resize: 'vertical',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Price ($)</label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            min="0"
            step="0.01"
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Campus Location *</label>
          <select
            name="campus_location"
            value={formData.campus_location}
            onChange={handleChange}
            required
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
            }}
          >
            <option value="">Select a location...</option>
            {CAMPUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Category *</label>
          <select
            name="category_id"
            value={formData.category_id}
            onChange={handleChange}
            required
            disabled={categoriesLoading && categories.length === 0}
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
            }}
          >
            <option value="">
              {categoriesLoading && categories.length === 0
                ? 'Loading categories...'
                : 'Select a category...'}
            </option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>
                {category.name}
              </option>
            ))}
          </select>
          {categoriesError && (
            <div
              style={{
                marginTop: '8px',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#fff4e6',
                color: '#92400e',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>{categoriesError}</span>
              <button
                type="button"
                onClick={() => refreshCategories(true)}
                style={{
                  border: 'none',
                  backgroundColor: '#f97316',
                  color: '#fff',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                Retry
              </button>
            </div>
          )}
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Photos <span style={{ color: '#666', fontWeight: 'normal' }}>(optional)</span></label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageSelect}
            disabled={submitting}
            style={{
              display: 'block',
              marginBottom: '8px',
            }}
          />
          <small style={{ display: 'block', color: '#6b7280' }}>
            Up to {MAX_IMAGES_PER_LISTING} images, {MAX_IMAGE_SIZE_MB}MB max each.
          </small>
          {imageError && (
            <div
              style={{
                marginTop: '8px',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#fde8e8',
                color: '#b91c1c',
              }}
            >
              {imageError}
            </div>
          )}
          {imageFiles.length > 0 && (
            <div
              style={{
                marginTop: '12px',
                display: 'grid',
                gap: '12px',
                gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              }}
            >
              {imageFiles.map((image) => (
                <div
                  key={image.id}
                  style={{
                    position: 'relative',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
                  }}
                >
                  <img
                    src={image.preview}
                    alt="Selected preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(image.id)}
                    style={{
                      position: 'absolute',
                      top: '6px',
                      right: '6px',
                      border: 'none',
                      backgroundColor: 'rgba(220, 53, 69, 0.9)',
                      color: '#fff',
                      borderRadius: '999px',
                      padding: '4px 10px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              flex: 1,
              backgroundColor: submitting ? '#ccc' : '#28a745',
              color: 'white',
              padding: '12px',
              fontSize: '16px',
              fontWeight: 'bold',
              border: 'none',
              borderRadius: '8px',
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            {submitLabel}
          </button>

          <Link
            to="/"
            style={{
              flex: 1,
              backgroundColor: '#6c757d',
              color: 'white',
              padding: '12px',
              fontSize: '16px',
              fontWeight: 'bold',
              textAlign: 'center',
              textDecoration: 'none',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onClick={clearSelectedImages}
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}


function ManageListings() {
  const navigate = useNavigate();
  const authedFetch = useAuthedFetch();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchUserListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await authedFetch('/listings.php?scope=mine');
      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.error || 'Failed to load listings');
      }

      const sanitized = normalizeListingImages(data.data || []);
      setListings(sanitized);
    } catch (err) {
      console.error('Error fetching listings:', err);
      setError('Unable to load your listings right now.');
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, [authedFetch]);

  useEffect(() => {
    fetchUserListings();
  }, [fetchUserListings]);

  const handleDelete = useCallback(
    async (id, title) => {
      if (!window.confirm(`Are you sure you want to delete "${title}"?`)) {
        return;
      }

      try {
        const response = await authedFetch('/delete_listing.php', {
          method: 'POST',
          body: JSON.stringify({ id }),
        });
        const data = await response.json();

        if (response.ok && data.success) {
          if (Array.isArray(data.deleted_images) && data.deleted_images.length > 0) {
            await deleteListingImages(data.deleted_images);
          }
          alert('Listing removed successfully!');
          LISTINGS_CACHE = null;
          LISTINGS_CACHE_AT = 0;
          fetchUserListings();
        } else {
          alert('Failed to delete listing: ' + (data.error || 'Unknown error'));
        }
      } catch (err) {
        alert('Error connecting to server: ' + err.message);
      }
    },
    [authedFetch, fetchUserListings]
  );

  if (loading) return <h2 style={{ padding: '20px' }}>Loading...</h2>;

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <h1>Manage My Listings</h1>
        <Link
          to="/"
          style={{
            backgroundColor: '#6c757d',
            color: 'white',
            padding: '12px 24px',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: 'bold',
          }}
        >
          ← Back to Home
        </Link>
      </div>

      {error && (
        <div
          style={{
            backgroundColor: '#f8d7da',
            color: '#721c24',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          {error}
        </div>
      )}

      {listings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ fontSize: '18px', color: '#666' }}>You haven't created any listings yet.</p>
          <Link
            to="/create"
            style={{
              display: 'inline-block',
              marginTop: '20px',
              backgroundColor: '#28a745',
              color: 'white',
              padding: '12px 24px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: 'bold',
            }}
          >
            Create Your First Listing
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {listings.map((item) => (
            <div
              key={item.id}
              style={{
                border: '1px solid #ddd',
                borderRadius: '10px',
                padding: '20px',
                backgroundColor: 'white',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <div style={{ flex: 1 }}>
                  {item.images && item.images.length > 0 && (
                    <div
                      style={{
                        marginBottom: '12px',
                        height: '140px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        backgroundColor: '#f1f5f9',
                      }}
                    >
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                  )}
                  <h3 style={{ margin: '0 0 10px 0' }}>{item.title}</h3>
                  <p style={{ fontWeight: 'bold', color: '#2c7', margin: '5px 0' }}>
                    {parseFloat(item.price) === 0 ? 'Free' : `$${item.price}`}
                  </p>
                  <p style={{ color: '#555', margin: '5px 0' }}>{item.description}</p>
                  <p style={{ color: '#888', fontSize: '14px', margin: '5px 0' }}>
                    <strong>Category:</strong> {item.category_name || 'Uncategorized'}
                  </p>
                  <p style={{ color: '#888', fontSize: '14px', margin: '5px 0' }}>
                    <strong>Location:</strong> {item.campus_location}
                  </p>
                  <p style={{ color: '#888', fontSize: '14px', margin: '5px 0' }}>
                    <strong>Status:</strong> {item.status}
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginLeft: '20px' }}>
                  <button
                    onClick={() => navigate(`/edit/${item.id}`)}
                    style={{
                      backgroundColor: '#ffc107',
                      color: '#000',
                      padding: '10px 20px',
                      border: 'none',
                      borderRadius: '5px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      minWidth: '100px',
                    }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id, item.title)}
                    style={{
                      backgroundColor: '#dc3545',
                      color: 'white',
                      padding: '10px 20px',
                      border: 'none',
                      borderRadius: '5px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      minWidth: '100px',
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EditListing() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const authedFetch = useAuthedFetch();
  const { categories, categoriesLoading, categoriesError, refreshCategories } = useCategories();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    campus_location: '',
    category_id: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [existingImages, setExistingImages] = useState([]);
  const [imagesToRemove, setImagesToRemove] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const newImagesRef = useRef([]);

  useEffect(() => {
    newImagesRef.current = newImages;
  }, [newImages]);

  useEffect(() => {
    return () => {
      newImagesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
      newImagesRef.current = [];
    };
  }, []);

  const clearNewImages = useCallback(() => {
    newImagesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
    newImagesRef.current = [];
    setNewImages([]);
  }, []);

  const handleExistingImageRemove = (imageUrl) => {
    setExistingImages((prev) => prev.filter((url) => url !== imageUrl));
    setImagesToRemove((prev) => (prev.includes(imageUrl) ? prev : [...prev, imageUrl]));
    setImageError('');
  };

  const handleNewImageSelect = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) {
      return;
    }

    const remainingSlots = MAX_IMAGES_PER_LISTING - existingImages.length;
    if (remainingSlots <= 0) {
      setImageError(`You already have ${MAX_IMAGES_PER_LISTING} images attached to this listing.`);
      event.target.value = '';
      return;
    }

    const newEntries = [];
    let validationMessage = '';

    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        validationMessage = 'Only image files can be uploaded.';
        return;
      }

      if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
        validationMessage = `Each image must be ${MAX_IMAGE_SIZE_MB}MB or smaller.`;
        return;
      }

      if (newImagesRef.current.length + newEntries.length >= remainingSlots) {
        validationMessage = `You can upload up to ${MAX_IMAGES_PER_LISTING} images per listing.`;
        return;
      }

      newEntries.push({
        file,
        preview: URL.createObjectURL(file),
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()
          .toString(36)
          .slice(2, 8)}`,
      });
    });

    if (validationMessage) {
      setImageError(validationMessage);
    } else {
      setImageError('');
    }

    if (newEntries.length > 0) {
      setNewImages((prev) => {
        const next = [...prev, ...newEntries].slice(0, remainingSlots);
        return next;
      });
    }

    event.target.value = '';
  };

  const handleRemoveNewImage = (imageId) => {
    setNewImages((prev) => {
      const removed = prev.find((item) => item.id === imageId);
      if (removed) {
        URL.revokeObjectURL(removed.preview);
      }
      return prev.filter((item) => item.id !== imageId);
    });
    setImageError('');
  };

  useEffect(() => {
    let active = true;

    async function loadListing() {
      try {
        const response = await fetch(`${API_BASE_URL}/listings.php?id=${id}`);
        const data = await response.json();
        if (!active) return;

        if (data.error) {
          setError('Listing not found');
          setLoading(false);
          return;
        }

        setFormData({
          title: data.title || '',
          description: data.description || '',
          price: data.price || '',
          campus_location: data.campus_location || '',
          category_id:
            data.category_id !== undefined && data.category_id !== null
              ? String(data.category_id)
              : '',
        });
        const initialImages = Array.isArray(data.images) ? data.images : [];
        setExistingImages(initialImages);
        setImagesToRemove([]);
        clearNewImages();
        setImageError('');
        setUploadProgress(0);
        setLoading(false);
      } catch (err) {
        if (active) {
          setError('Error loading listing: ' + err.message);
          setLoading(false);
        }
      }
    }

    loadListing();
    return () => {
      active = false;
    };
  }, [id, clearNewImages]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setImageError('');
    setUploadProgress(0);

    if (!formData.category_id) {
      setSubmitting(false);
      setError('Please select a category for your listing.');
      return;
    }

    const submitData = {
      id: parseInt(id, 10),
      ...formData,
      price: formData.price === '' ? '0.00' : formData.price,
      category_id: parseInt(formData.category_id, 10),
    };

    const currentUser = auth.currentUser;
    const userId = currentUser ? currentUser.uid : '';

    let uploadedUrls = [];

    try {
      uploadedUrls = await uploadListingImages(
        userId,
        newImagesRef.current.map((item) => item.file),
        (progress) => setUploadProgress(progress)
      );
    } catch (uploadErr) {
      const partialUploads = uploadErr.uploadedUrls || [];
      if (partialUploads.length > 0) {
        await deleteListingImages(partialUploads);
      }
      setSubmitting(false);
      setError(uploadErr.message ? `Image upload failed: ${uploadErr.message}` : 'Image upload failed.');
      return;
    }

    const finalImages = [...existingImages, ...uploadedUrls];

    try {
      const response = await authedFetch('/update_listing.php', {
        method: 'POST',
        body: JSON.stringify({
          ...submitData,
          images: finalImages,
        }),
      });

      const data = await response.json();

      if (data.success) {
        if (imagesToRemove.length > 0) {
          await deleteListingImages(imagesToRemove);
        }
        clearNewImages();
        setImagesToRemove([]);
        setExistingImages(finalImages);
        alert('Listing updated successfully!');
        LISTINGS_CACHE = null;
        LISTINGS_CACHE_AT = 0;
        navigate('/manage');
      } else {
        setError(data.error || 'Failed to update listing');
        if (uploadedUrls.length > 0) {
          await deleteListingImages(uploadedUrls);
        }
      }
    } catch (err) {
      setError('Error connecting to server: ' + err.message);
      if (uploadedUrls.length > 0) {
        await deleteListingImages(uploadedUrls);
      }
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  if (loading) return <h2 style={{ padding: '20px' }}>Loading...</h2>;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const remainingUploadSlots = Math.max(
    0,
    MAX_IMAGES_PER_LISTING - (existingImages.length + newImages.length)
  );
  const submitLabel = submitting
    ? newImagesRef.current.length > 0 && uploadProgress > 0 && uploadProgress < 1
      ? `Uploading... ${Math.round(uploadProgress * 100)}%`
      : 'Saving...'
    : 'Save Changes';

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '720px', margin: '0 auto' }}>
      <h1>Edit Listing</h1>

      {error && (
        <div
          style={{
            backgroundColor: '#f8d7da',
            color: '#721c24',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Title *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Description *</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
            rows="4"
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
              resize: 'vertical',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Price ($) <span style={{ color: '#666', fontWeight: 'normal' }}>(leave blank for free)</span>
          </label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            min="0"
            step="0.01"
            placeholder="0.00 (free if blank)"
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Campus Location *</label>
          <select
            name="campus_location"
            value={formData.campus_location}
            onChange={handleChange}
            required
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
            }}
          >
            <option value="">Select a location...</option>
            {CAMPUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Category *</label>
          <select
            name="category_id"
            value={formData.category_id}
            onChange={handleChange}
            required
            disabled={categoriesLoading && categories.length === 0}
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ddd',
              borderRadius: '5px',
            }}
          >
            <option value="">
              {categoriesLoading && categories.length === 0
                ? 'Loading categories...'
                : 'Select a category...'}
            </option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>
                {category.name}
              </option>
            ))}
          </select>
          {categoriesError && (
            <div
              style={{
                marginTop: '8px',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#fff4e6',
                color: '#92400e',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>{categoriesError}</span>
              <button
                type="button"
                onClick={() => refreshCategories(true)}
                style={{
                  border: 'none',
                  backgroundColor: '#f97316',
                  color: '#fff',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                Retry
              </button>
            </div>
          )}
        </div>


        {existingImages.length > 0 && (
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Existing Photos</label>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {existingImages.map((imageUrl) => (
                <div
                  key={imageUrl}
                  style={{
                    position: 'relative',
                    width: '150px',
                    height: '150px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
                    backgroundColor: '#f1f5f9',
                  }}
                >
                  <img
                    src={imageUrl}
                    alt="Existing listing"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleExistingImageRemove(imageUrl)}
                    style={{
                      position: 'absolute',
                      top: '6px',
                      right: '6px',
                      border: 'none',
                      backgroundColor: 'rgba(220, 53, 69, 0.9)',
                      color: '#fff',
                      borderRadius: '999px',
                      padding: '4px 10px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <small style={{ display: 'block', marginTop: '8px', color: '#6b7280' }}>
              Removed photos are deleted from storage after you save changes.
            </small>
          </div>
        )}

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Add New Photos</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleNewImageSelect}
            disabled={submitting || remainingUploadSlots <= 0}
            style={{
              display: 'block',
              marginBottom: '8px',
            }}
          />
          <small style={{ display: 'block', color: '#6b7280' }}>
            {remainingUploadSlots > 0
              ? `You can add ${remainingUploadSlots} more ${remainingUploadSlots === 1 ? 'image' : 'images'} (max ${MAX_IMAGES_PER_LISTING}).`
              : 'You have reached the maximum number of images for this listing.'}
          </small>
          {imageError && (
            <div
              style={{
                marginTop: '8px',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#fde8e8',
                color: '#b91c1c',
              }}
            >
              {imageError}
            </div>
          )}
          {newImages.length > 0 && (
            <div
              style={{
                marginTop: '12px',
                display: 'grid',
                gap: '12px',
                gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              }}
            >
              {newImages.map((image) => (
                <div
                  key={image.id}
                  style={{
                    position: 'relative',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
                    backgroundColor: '#f1f5f9',
                  }}
                >
                  <img
                    src={image.preview}
                    alt="New upload preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveNewImage(image.id)}
                    style={{
                      position: 'absolute',
                      top: '6px',
                      right: '6px',
                      border: 'none',
                      backgroundColor: 'rgba(220, 53, 69, 0.9)',
                      color: '#fff',
                      borderRadius: '999px',
                      padding: '4px 10px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              flex: 1,
              backgroundColor: submitting ? '#ccc' : '#28a745',
              color: 'white',
              padding: '12px',
              fontSize: '16px',
              fontWeight: 'bold',
              border: 'none',
              borderRadius: '8px',
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            {submitLabel}
          </button>

          <Link
            to="/manage"
            style={{
              flex: 1,
              backgroundColor: '#6c757d',
              color: 'white',
              padding: '12px',
              fontSize: '16px',
              fontWeight: 'bold',
              textAlign: 'center',
              textDecoration: 'none',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onClick={clearNewImages}
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

function ListingDetail() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadListing() {
      try {
        const response = await fetch(`${API_BASE_URL}/listings.php?id=${id}`);
        const data = await response.json();
        if (!active) return;
        if (data.error) {
          setError(data.error);
          return;
        }
        setListing({
          ...data,
          category_id:
            data.category_id !== undefined && data.category_id !== null
              ? String(data.category_id)
              : '',
          category_name: data.category_name || '',
          category_slug: data.category_slug || '',
          images: Array.isArray(data.images) ? data.images : [],
        });
      } catch (err) {
        if (active) {
          setError('Error loading listing: ' + err.message);
        }
      }
    }

    loadListing();
    return () => {
      active = false;
    };
  }, [id]);

  if (error) return <p style={{ padding: '20px' }}>{error}</p>;
  if (!listing) return <p style={{ padding: '20px' }}>Loading...</p>;

  return (
    <div style={{ padding: '20px' }}>
      <h2>{listing.title}</h2>
      {listing.images && listing.images.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <div
            style={{
              borderRadius: '12px',
              overflow: 'hidden',
              backgroundColor: '#f1f5f9',
              marginBottom: listing.images.length > 1 ? '12px' : '0',
            }}
          >
            <img
              src={listing.images[0]}
              alt={listing.title}
              style={{ width: '100%', maxHeight: '360px', objectFit: 'cover' }}
            />
          </div>
          {listing.images.length > 1 && (
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {listing.images.slice(1).map((imageUrl, index) => (
                <img
                  key={imageUrl}
                  src={imageUrl}
                  alt={`${listing.title} thumbnail ${index + 2}`}
                  style={{
                    width: '120px',
                    height: '120px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    backgroundColor: '#f1f5f9',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}
      <p>
        <strong>Price:</strong> {parseFloat(listing.price) === 0 ? 'Free' : `$${listing.price}`}
      </p>
      {listing.category_name && (
        <p>
          <strong>Category:</strong> {listing.category_name}
        </p>
      )}
      <p>{listing.description}</p>
      <p>
        <strong>Location:</strong> {listing.campus_location}
      </p>
      <Link to="/">⬅ Back to Listings</Link>
    </div>
  );
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading } = useAuth();
  const [formState, setFormState] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/';

  useEffect(() => {
    if (!loading && user) {
      navigate(from, { replace: true });
    }
  }, [user, loading, navigate, from]);

  const handleChange = (e) => {
    setFormState((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await signInWithEmailAndPassword(auth, formState.email, formState.password);
      LISTINGS_CACHE = null;
      LISTINGS_CACHE_AT = 0;
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>CampusConnect</h1>
        <p>Welcome back. Sign in to continue.</p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Email
            <input
              type="email"
              name="email"
              value={formState.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              value={formState.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer">
          Don’t have an account? <Link to="/signup">Create one</Link>
        </p>
      </div>
    </div>
  );
}

function Signup() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [formState, setFormState] = useState({ email: '', password: '', confirm: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user) {
      navigate('/', { replace: true });
    }
  }, [user, loading, navigate]);

  const handleChange = (e) => {
    setFormState((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formState.password !== formState.confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await createUserWithEmailAndPassword(auth, formState.email, formState.password);
      LISTINGS_CACHE = null;
      LISTINGS_CACHE_AT = 0;
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>CampusConnect</h1>
        <p>Create your account to get started.</p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Email
            <input
              type="email"
              name="email"
              value={formState.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              value={formState.password}
              onChange={handleChange}
              autoComplete="new-password"
              required
              minLength={8}
            />
          </label>
          <label>
            Confirm Password
            <input
              type="password"
              name="confirm"
              value={formState.confirm}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

function AuthLayoutStyles() {
  return (
    <style>
      {`
        .auth-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #f6f8fb, #e9edf3);
          font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif;
          padding: 24px;
        }
        .auth-card {
          width: 100%;
          max-width: 400px;
          background: #ffffff;
          border-radius: 16px;
          box-shadow: 0 10px 15px -3px rgba(2, 6, 23, 0.08),
                      0 4px 6px -4px rgba(2, 6, 23, 0.06);
          padding: 32px;
          border: 1px solid #e5e7eb;
        }
        .auth-card h1 {
          margin: 0 0 8px;
          font-size: 24px;
        }
        .auth-card p {
          margin: 0 0 24px;
          color: #475569;
        }
        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .auth-form label {
          display: flex;
          flex-direction: column;
          font-size: 14px;
          color: #475569;
          gap: 6px;
        }
        .auth-form input {
          padding: 12px;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          font-size: 15px;
        }
        .auth-form input:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2);
        }
        .auth-form button {
          margin-top: 8px;
          padding: 12px;
          border: none;
          border-radius: 10px;
          background: #2563eb;
          color: white;
          font-weight: 600;
          font-size: 16px;
          cursor: pointer;
          transition: background 120ms ease;
        }
        .auth-form button:disabled {
          background: #94a3b8;
          cursor: not-allowed;
        }
        .auth-error {
          margin: 12px 0;
          padding: 12px;
          border-radius: 8px;
          background: #fee2e2;
          color: #b91c1c;
        }
        .auth-footer {
          margin-top: 16px;
          color: #475569;
          font-size: 14px;
          text-align: center;
        }
        .auth-footer a {
          color: #2563eb;
          text-decoration: none;
        }
        .auth-footer a:hover {
          text-decoration: underline;
        }
      `}
    </style>
  );
}

export default function App() {
  return (
    <Router>
      <AuthLayoutStyles />
      <Routes>
        <Route
          path="/"
          element={
            <RequireAuth>
              <Listings />
            </RequireAuth>
          }
        />
        <Route
          path="/create"
          element={
            <RequireAuth>
              <CreateListing />
            </RequireAuth>
          }
        />
        <Route
          path="/manage"
          element={
            <RequireAuth>
              <ManageListings />
            </RequireAuth>
          }
        />
        <Route
          path="/edit/:id"
          element={
            <RequireAuth>
              <EditListing />
            </RequireAuth>
          }
        />
        <Route
          path="/listing/:id"
          element={
            <RequireAuth>
              <ListingDetail />
            </RequireAuth>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
