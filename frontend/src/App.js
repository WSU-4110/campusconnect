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
import { auth } from './firebase';
import { useAuth } from './context/AuthContext';
import { RequireAuth } from './components/RequireAuth';
import { LogoutButton } from './components/LogoutButton';
import { ConversationList } from './components/ConversationList';
import { ConversationDetail } from './components/ConversationDetail';
import { ContactSellerButton } from './components/ContactSellerButton';
import { UserProfile } from './components/UserProfile';
import { RatingDisplay } from './components/RatingDisplay';
import { RatingModal } from './components/RatingModal';
import { useAuthedFetch } from './hooks/useAuthedFetch';
import { useCategories } from './hooks/useCategories';
import {
  API_BASE_URL,
  CAMPUS_OPTIONS,
  MAX_IMAGES_PER_LISTING,
  MAX_IMAGE_SIZE_MB,
  LISTINGS_CACHE_TTL,
} from './utils/constants';
import {
  createDefaultFilters,
  normalizeListingImages,
  getListingsCache,
  setListingsCache,
  clearListingsCache,
  isListingsCacheValid,
} from './utils/listingHelpers';
import {
  uploadListingImages,
  deleteListingImages,
} from './utils/imageUpload';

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
    clearListingsCache();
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
        if (!filtersActive && isListingsCacheValid(LISTINGS_CACHE_TTL)) {
          setListings(getListingsCache());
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
            setListingsCache(items);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching listings:', err);
          setListings([]);
          if (err.isConnectionError) {
            setError('Backend server is not running. Please start the API server at http://localhost:8080');
          } else {
            setError('Unable to load listings right now. Please try again.');
          }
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
        className="mobile-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
        }}
      >
        <h1 style={{ margin: 0, fontSize: 'clamp(20px, 4vw, 28px)' }}>CampusConnect Marketplace!</h1>
        <div className="mobile-nav-buttons" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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
              minHeight: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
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
              minHeight: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            Manage Listings
          </Link>
          <Link
            to="/messages"
            style={{
              backgroundColor: '#6c757d',
              color: 'white',
              padding: '12px 24px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: 'bold',
              fontSize: '16px',
              minHeight: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            💬 Messages
          </Link>
          <LogoutButton />
        </div>
      </div>

      <form
        className="mobile-filter-form"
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

        <div className="mobile-filter-buttons" style={{ display: 'flex', gap: '8px' }}>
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
              minHeight: '44px',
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
              minHeight: '44px',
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
          className="mobile-grid"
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
              className="mobile-listing-card"
              style={{
                border: '1px solid #ddd',
                borderRadius: '10px',
                padding: '15px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                backgroundColor: 'white',
                textDecoration: 'none',
                color: 'inherit',
                display: 'block',
              }}
            >
              {item.images && item.images.length > 0 && (
                <div
                  className="mobile-listing-image"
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
    console.log('Form submitted!', formData);
    
    // Reset errors
    setError('');
    setImageError('');
    setUploadProgress(0);

    // Validate required fields
    const errors = [];
    if (!formData.title || formData.title.trim() === '') {
      errors.push('Title is required');
    }
    if (!formData.description || formData.description.trim() === '') {
      errors.push('Description is required');
    }
    if (!formData.campus_location || formData.campus_location === '') {
      errors.push('Campus location is required');
    }
    if (!formData.category_id || formData.category_id === '') {
      errors.push('Category is required');
    }

    if (errors.length > 0) {
      setError(errors.join('. '));
      return;
    }

    const categoryIdNum = parseInt(formData.category_id, 10);
    if (isNaN(categoryIdNum) || categoryIdNum <= 0) {
      setError('Invalid category selected. Please try again.');
      return;
    }
    
    console.log('Category validation passed:', categoryIdNum);
    
    setSubmitting(true);

    const submitData = {
      ...formData,
      price: formData.price === '' ? '0.00' : formData.price,
      category_id: categoryIdNum,
    };

    const currentUser = auth.currentUser;
    const userId = currentUser ? currentUser.uid : '';
    console.log('User ID:', userId, 'Current user:', currentUser);

    if (!userId) {
      setSubmitting(false);
      setError('You must be logged in to create a listing.');
      return;
    }

    let uploadedUrls = [];

    // Try to upload images, but don't block listing creation if it fails
    if (imageFilesRef.current.length > 0) {
      try {
        console.log('Starting image upload...');
        console.log('imageFilesRef.current:', imageFilesRef.current);
        const filesToUpload = imageFilesRef.current.map((item) => item.file).filter(Boolean);
        console.log('Files to upload:', filesToUpload.length, filesToUpload);
        uploadedUrls = await uploadListingImages(
          userId,
          filesToUpload,
          (progress) => setUploadProgress(progress)
        );
        console.log('Image upload complete, URLs:', uploadedUrls);
      } catch (uploadErr) {
        console.warn('Image upload failed (continuing without images):', uploadErr);
        // Clean up any partial uploads
        const partialUploads = uploadErr.uploadedUrls || [];
        if (partialUploads.length > 0) {
          try {
            await deleteListingImages(partialUploads);
          } catch (deleteErr) {
            console.warn('Failed to clean up partial uploads:', deleteErr);
          }
        }
        // Continue with empty array - listing will be created without images
        uploadedUrls = [];
        // Show a non-blocking warning instead of error
        setImageError('Note: Images could not be uploaded. Listing will be created without photos.');
      }
    } else {
      console.log('No images to upload');
    }

    try {
      console.log('Submitting listing data:', { ...submitData, images: uploadedUrls });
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
      console.log('Response status:', response.status);

      const data = await response.json();
      console.log('Response data:', data);

      if (data.success) {
        alert('Listing created successfully!');
        clearListingsCache();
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
      console.error('Error submitting listing:', err);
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
    <div className="mobile-form" style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '720px', margin: '0 auto' }}>
      <h1 style={{ fontSize: 'clamp(24px, 5vw, 32px)' }}>Create a New Listing</h1>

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

      <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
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
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Photos <span style={{ color: '#666', fontWeight: 'normal' }}>(optional - currently disabled)</span></label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageSelect}
            disabled={true}
            style={{
              display: 'block',
              marginBottom: '8px',
              opacity: 0.6,
              cursor: 'not-allowed',
            }}
            title="Image uploads are temporarily disabled. Configure Firebase Storage to enable this feature."
          />
          <small style={{ display: 'block', color: '#6b7280', fontStyle: 'italic' }}>
            Image uploads are temporarily disabled. You can create listings without photos. To enable image uploads, configure Firebase Storage billing.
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

        <div className="mobile-form-buttons" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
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
              minHeight: '44px',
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
              minHeight: '44px',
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
          clearListingsCache();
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
    <div className="mobile-padding" style={{ padding: '20px', fontFamily: 'Arial' }}>
      <div
        className="mobile-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <h1 style={{ margin: 0, fontSize: 'clamp(20px, 4vw, 28px)' }}>Manage My Listings</h1>
        <Link
          to="/"
          style={{
            backgroundColor: '#6c757d',
            color: 'white',
            padding: '12px 24px',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: 'bold',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
                <div className="mobile-form-buttons" style={{ display: 'flex', flexDirection: 'row', gap: '10px', width: '100%' }}>
                  <button
                    onClick={() => navigate(`/edit/${item.id}`)}
                    style={{
                      flex: 1,
                      backgroundColor: '#ffc107',
                      color: '#000',
                      padding: '10px 20px',
                      border: 'none',
                      borderRadius: '5px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      minHeight: '44px',
                    }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id, item.title)}
                    style={{
                      flex: 1,
                      backgroundColor: '#dc3545',
                      color: 'white',
                      padding: '10px 20px',
                      border: 'none',
                      borderRadius: '5px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      minHeight: '44px',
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

        if (!data.success || !data.data || data.error) {
          setError(data.error || 'Listing not found');
          setLoading(false);
          return;
        }

        const listing = data.data;
        setFormData({
          title: listing.title || '',
          description: listing.description || '',
          price: listing.price || '',
          campus_location: listing.campus_location || '',
          category_id:
            listing.category_id !== undefined && listing.category_id !== null
              ? String(listing.category_id)
              : '',
        });
        const initialImages = Array.isArray(listing.images) ? listing.images : [];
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
        clearListingsCache();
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
    <div className="mobile-form" style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '720px', margin: '0 auto' }}>
      <h1 style={{ fontSize: 'clamp(24px, 5vw, 32px)' }}>Edit Listing</h1>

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

        <div className="mobile-form-buttons" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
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
              minHeight: '44px',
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
              minHeight: '44px',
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
  const { user } = useAuth();
  const authedFetch = useAuthedFetch();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState('');
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [canRate, setCanRate] = useState(false);
  const [hasRated, setHasRated] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadListing() {
      try {
        const response = await fetch(`${API_BASE_URL}/listings.php?id=${id}`);
        const data = await response.json();
        if (!active) return;
        if (!data.success || !data.data || data.error) {
          setError(data.error || 'Listing not found');
          return;
        }
        const listing = data.data;
        setListing({
          ...listing,
          category_id:
            listing.category_id !== undefined && listing.category_id !== null
              ? String(listing.category_id)
              : '',
          category_name: listing.category_name || '',
          category_slug: listing.category_slug || '',
          images: Array.isArray(listing.images) ? listing.images : [],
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

  // Check if user can rate this listing
  useEffect(() => {
    if (!listing || !user) {
      setCanRate(false);
      return;
    }

    // Can't rate if you're the seller
    if (listing.user_id && String(listing.user_id) === String(user.uid)) {
      setCanRate(false);
      return;
    }

    // Check if user already rated
    async function checkRating() {
      try {
        // We need to get the user's database ID first
        // For now, we'll check if they can rate (will verify in modal)
        setCanRate(true);
      } catch (err) {
        console.error('Error checking rating:', err);
        setCanRate(false);
      }
    }

    checkRating();
  }, [listing, user]);

  const handleRatingSuccess = () => {
    setShowRatingModal(false);
    setHasRated(true);
    setCanRate(false);
    // Refresh could be added here to update ratings display
  };

  if (error) return <p style={{ padding: '20px' }}>{error}</p>;
  if (!listing) return <p style={{ padding: '20px' }}>Loading...</p>;

  return (
    <div className="mobile-padding" style={{ padding: '20px' }}>
      <h2 style={{ fontSize: 'clamp(20px, 5vw, 28px)', wordWrap: 'break-word' }}>{listing.title}</h2>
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
            <div className="mobile-grid-2" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'flex-start' }}>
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
                    maxWidth: '100%',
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
      
      {/* Seller Info */}
      <div style={{ marginTop: '20px', marginBottom: '20px', padding: '16px', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
        <p style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#666' }}>
          <strong>Sold by:</strong>{' '}
          <Link to={`/profile/${listing.user_id}`} style={{ color: '#007bff', textDecoration: 'none' }}>
            View Seller Profile →
          </Link>
        </p>
        {canRate && !hasRated && (
          <button
            onClick={() => setShowRatingModal(true)}
            style={{
              backgroundColor: '#ffc107',
              color: '#333',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 20px',
              fontWeight: 'bold',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            ⭐ Rate This Seller
          </button>
        )}
      </div>

      <div style={{ marginTop: '20px', marginBottom: '20px' }}>
        <ContactSellerButton listingId={listing.id} sellerId={listing.user_id} />
      </div>

      {/* Ratings for this listing */}
      <div style={{ marginTop: '32px', marginBottom: '20px' }}>
        <RatingDisplay listingId={listing.id} />
      </div>

      <Link to="/">⬅ Back to Listings</Link>

      {/* Rating Modal */}
      {showRatingModal && listing && (
        <RatingModal
          listingId={listing.id}
          rateeId={listing.user_id}
          listingTitle={listing.title}
          onClose={() => setShowRatingModal(false)}
          onSuccess={handleRatingSuccess}
        />
      )}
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
      clearListingsCache();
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
      clearListingsCache();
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
        <Route
          path="/messages"
          element={
            <RequireAuth>
              <ConversationList />
            </RequireAuth>
          }
        />
        <Route
          path="/messages/:listingId/:otherUserId"
          element={
            <RequireAuth>
              <ConversationDetail />
            </RequireAuth>
          }
        />
        <Route path="/profile/:userId" element={<UserProfile />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
