import React, { useCallback, useEffect, useState } from 'react';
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

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/api';

// Lightweight client-side cache for listings to reduce refetch delays
let LISTINGS_CACHE = null;
let LISTINGS_CACHE_AT = 0;
const LISTINGS_CACHE_TTL = 30000; // 30s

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
  const authedFetch = useAuthedFetch();

  useEffect(() => {
    let cancelled = false;
    const now = Date.now();

    async function loadListings() {
      try {
        if (LISTINGS_CACHE && now - LISTINGS_CACHE_AT < LISTINGS_CACHE_TTL) {
          setListings(LISTINGS_CACHE);
          setLoading(false);
          return;
        }

        const response = await authedFetch('/listings.php', {}, false);
        const data = await response.json();
        const items = data.data || data || [];

        if (!cancelled) {
          setListings(items);
          LISTINGS_CACHE = items;
          LISTINGS_CACHE_AT = Date.now();
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching listings:', err);
          setListings([]);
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
  }, [authedFetch]);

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
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    campus_location: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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

    const submitData = {
      ...formData,
      price: formData.price === '' ? '0.00' : formData.price,
    };

    try {
      const response = await authedFetch(
        '/create_listing.php',
        {
          method: 'POST',
          body: JSON.stringify(submitData),
        },
        true
      );

      const data = await response.json();

      if (data.success) {
        alert('Listing created successfully!');
        LISTINGS_CACHE = null;
        LISTINGS_CACHE_AT = 0;
        navigate('/');
      } else {
        setError(data.error || 'Failed to create listing');
      }
    } catch (err) {
      setError('Error connecting to server: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '600px', margin: '0 auto' }}>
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
            <option value="Main Campus">Main Campus</option>
            <option value="North Campus">North Campus</option>
            <option value="South Campus">South Campus</option>
            <option value="East Campus">East Campus</option>
            <option value="West Campus">West Campus</option>
          </select>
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
            {submitting ? 'Creating...' : 'Create Listing'}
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

      setListings(data.data || []);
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
                  <h3 style={{ margin: '0 0 10px 0' }}>{item.title}</h3>
                  <p style={{ fontWeight: 'bold', color: '#2c7', margin: '5px 0' }}>
                    {parseFloat(item.price) === 0 ? 'Free' : `$${item.price}`}
                  </p>
                  <p style={{ color: '#555', margin: '5px 0' }}>{item.description}</p>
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
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    campus_location: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
        });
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
  }, [id]);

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

    const submitData = {
      id: parseInt(id, 10),
      ...formData,
      price: formData.price === '' ? '0.00' : formData.price,
    };

    try {
      const response = await authedFetch('/update_listing.php', {
        method: 'POST',
        body: JSON.stringify(submitData),
      });

      const data = await response.json();

      if (data.success) {
        alert('Listing updated successfully!');
        LISTINGS_CACHE = null;
        LISTINGS_CACHE_AT = 0;
        navigate('/manage');
      } else {
        setError(data.error || 'Failed to update listing');
      }
    } catch (err) {
      setError('Error connecting to server: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <h2 style={{ padding: '20px' }}>Loading...</h2>;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '600px', margin: '0 auto' }}>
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
            <option value="Main Campus">Main Campus</option>
            <option value="North Campus">North Campus</option>
            <option value="South Campus">South Campus</option>
            <option value="East Campus">East Campus</option>
            <option value="West Campus">West Campus</option>
          </select>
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
            {submitting ? 'Updating...' : 'Update Listing'}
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
        setListing(data);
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
      <p>
        <strong>Price:</strong> {parseFloat(listing.price) === 0 ? 'Free' : `$${listing.price}`}
      </p>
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
