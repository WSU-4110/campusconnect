import React, { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useParams,
  useNavigate,
} from "react-router-dom";

// Simple auth guard: requires localStorage flag set by /auth pages
function RequireAuth({ children }) {
  const isAuthed = typeof window !== 'undefined' && localStorage.getItem('cc_auth') === '1';
  if (isAuthed) return children;
  const loginUrl = getLoginUrl();
  // Cross-origin redirect to static login page, preserving target
  window.location.assign(loginUrl);
  return null;
}

function getLoginUrl() {
  const redirect = encodeURIComponent(window.location.href);
  // Serve auth from CRA public directory (same origin)
  return `/auth/login.html?redirect=${redirect}`;
}

// Lightweight client-side cache for listings to reduce refetch delays
let LISTINGS_CACHE = null;
let LISTINGS_CACHE_AT = 0;
const LISTINGS_CACHE_TTL = 30000; // 30s

function logout() {
  try {
    localStorage.removeItem('cc_auth');
    localStorage.removeItem('cc_user_email');
  } catch {}
  window.location.assign('/auth/login.html');
}

function Listings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const now = Date.now();
    if (LISTINGS_CACHE && now - LISTINGS_CACHE_AT < LISTINGS_CACHE_TTL) {
      setListings(LISTINGS_CACHE);
      setLoading(false);
      return;
    }
    fetch("http://localhost:8080/api/listings.php")
      .then((res) => res.json())
      .then((data) => {
        const items = data.data || data || [];
        setListings(items);
        LISTINGS_CACHE = items;
        LISTINGS_CACHE_AT = Date.now();
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching listings:", err);
        setLoading(false);
      });
  }, []);

  if (loading) return <h2>Loading...</h2>;

  return (
    <div style={{ padding: "20px", fontFamily: "Arial" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1>CampusConnect Marketplace!</h1>
        <div style={{ display: "flex", gap: "8px" }}>
          <Link
            to="/create"
            style={{
              backgroundColor: "#28a745",
              color: "white",
              padding: "12px 24px",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "bold",
              fontSize: "16px",
            }}
          >
            + Create Listing
          </Link>
          <Link
            to="/manage"
            style={{
              backgroundColor: "#007bff",
              color: "white",
              padding: "12px 24px",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "bold",
              fontSize: "16px",
            }}
          >
            Manage Listings
          </Link>
          <button
            onClick={logout}
            style={{
              backgroundColor: "#6c757d",
              color: "white",
              padding: "12px 24px",
              borderRadius: "8px",
              border: "none",
              fontWeight: "bold",
              fontSize: "16px",
              cursor: "pointer",
            }}
          >
            Logout
          </button>
        </div>
      </div>

      {listings.length === 0 ? (
        <p>No listings found.......</p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "20px",
            marginTop: "20px",
          }}
        >
          {listings.map((item) => (
            <Link
              to={`/listing/${item.id}`}
              key={item.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: "10px",
                padding: "15px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
                backgroundColor: "white",
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <h3 style={{ margin: "0 0 10px 0" }}>{item.title}</h3>
              <p style={{ fontWeight: "bold", color: "#2c7" }}>
                {parseFloat(item.price) === 0 ? "Free" : `$${item.price}`}
              </p>
              <p style={{ color: "#555", fontSize: "14px" }}>
                {item.description}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function CreateListing() {  // Function Handles Listing Creation
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    user_id: 1, // Default to user 1 for now
    title: "",
    description: "",
    price: "",
    campus_location: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const submitData = {
      ...formData,
      price: formData.price === "" ? "0.00" : formData.price
    };

    try {
      const response = await fetch("http://localhost:8080/api/create_listing.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(submitData),
      });

      const data = await response.json();

      if (data.success) {
        alert("Listing created successfully!");
        // Invalidate listings cache so home refreshes quickly with new item
        LISTINGS_CACHE = null; LISTINGS_CACHE_AT = 0;
        navigate("/");
      } else {
        setError(data.error || "Failed to create listing");
      }
    } catch (err) {
      setError("Error connecting to server: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ padding: "20px", fontFamily: "Arial", maxWidth: "600px", margin: "0 auto" }}>
      <h1>Create a New Listing</h1>
      
      {error && (
        <div style={{
          backgroundColor: "#f8d7da",
          color: "#721c24",
          padding: "12px",
          borderRadius: "8px",
          marginBottom: "20px",
        }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
        <div>
          <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>
            Title *
          </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            style={{
              width: "100%",
              padding: "10px",
              fontSize: "16px",
              border: "1px solid #ddd",
              borderRadius: "5px",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>
            Description *
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
            rows="4"
            style={{
              width: "100%",
              padding: "10px",
              fontSize: "16px",
              border: "1px solid #ddd",
              borderRadius: "5px",
              resize: "vertical",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>
            Price ($)
          </label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            min="0"
            step="1"
            style={{
              width: "100%",
              padding: "10px",
              fontSize: "16px",
              border: "1px solid #ddd",
              borderRadius: "5px",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>
            Campus Location *
          </label>
          <select
            name="campus_location"
            value={formData.campus_location}
            onChange={handleChange}
            required
            style={{
              width: "100%",
              padding: "10px",
              fontSize: "16px",
              border: "1px solid #ddd",
              borderRadius: "5px",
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

        <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              flex: 1,
              backgroundColor: submitting ? "#ccc" : "#28a745",
              color: "white",
              padding: "12px",
              fontSize: "16px",
              fontWeight: "bold",
              border: "none",
              borderRadius: "8px",
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            {submitting ? "Creating..." : "Create Listing"}
          </button>
          
          <Link
            to="/"
            style={{
              flex: 1,
              backgroundColor: "#6c757d",
              color: "white",
              padding: "12px",
              fontSize: "16px",
              fontWeight: "bold",
              textAlign: "center",
              textDecoration: "none",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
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
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const currentUserId = 1; // Default user for now

  useEffect(() => {
    fetchUserListings();
  }, []);

  const fetchUserListings = () => {
    fetch(`http://localhost:8080/api/listings.php?user_id=${currentUserId}`)
      .then((res) => res.json())
      .then((data) => {
        setListings(data.data || data || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching listings:", err);
        setLoading(false);
      });
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:8080/api/delete_listing.php`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();

      if (data.success) {
        alert("Listing deleted successfully!");
        // Invalidate home cache so changes reflect when navigating back
        LISTINGS_CACHE = null; LISTINGS_CACHE_AT = 0;
        fetchUserListings(); // Refresh the list
      } else {
        alert("Failed to delete listing: " + (data.error || "Unknown error"));
      }
    } catch (err) {
      alert("Error connecting to server: " + err.message);
    }
  };

  if (loading) return <h2>Loading...</h2>;

  return (
    <div style={{ padding: "20px", fontFamily: "Arial" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1>Manage My Listings</h1>
        <Link
          to="/"
          style={{
            backgroundColor: "#6c757d",
            color: "white",
            padding: "12px 24px",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: "bold",
          }}
        >
          ← Back to Home
        </Link>
      </div>

      {listings.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px" }}>
          <p style={{ fontSize: "18px", color: "#666" }}>You haven't created any listings yet.</p>
          <Link
            to="/create"
            style={{
              display: "inline-block",
              marginTop: "20px",
              backgroundColor: "#28a745",
              color: "white",
              padding: "12px 24px",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "bold",
            }}
          >
            Create Your First Listing
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
          {listings.map((item) => (
            <div
              key={item.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: "10px",
                padding: "20px",
                backgroundColor: "white",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: "0 0 10px 0" }}>{item.title}</h3>
                  <p style={{ fontWeight: "bold", color: "#2c7", margin: "5px 0" }}>
                    {parseFloat(item.price) === 0 ? "Free" : `$${item.price}`}
                  </p>
                  <p style={{ color: "#555", margin: "5px 0" }}>{item.description}</p>
                  <p style={{ color: "#888", fontSize: "14px", margin: "5px 0" }}>
                    <strong>Location:</strong> {item.campus_location}
                  </p>
                  <p style={{ color: "#888", fontSize: "14px", margin: "5px 0" }}>
                    <strong>Status:</strong> {item.status}
                  </p>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginLeft: "20px" }}>
                  <button
                    onClick={() => navigate(`/edit/${item.id}`)}
                    style={{
                      backgroundColor: "#ffc107",
                      color: "#000",
                      padding: "10px 20px",
                      border: "none",
                      borderRadius: "5px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      minWidth: "100px",
                    }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id, item.title)}
                    style={{
                      backgroundColor: "#dc3545",
                      color: "white",
                      padding: "10px 20px",
                      border: "none",
                      borderRadius: "5px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      minWidth: "100px",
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
  const { id } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    campus_location: "",
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Fetch the listing data
    fetch(`http://localhost:8080/api/listings.php?id=${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError("Listing not found");
          setLoading(false);
          return;
        }
        setFormData({
          title: data.title || "",
          description: data.description || "",
          price: data.price || "",
          campus_location: data.campus_location || "",
        });
        setLoading(false);
      })
      .catch((err) => {
        setError("Error loading listing: " + err.message);
        setLoading(false);
      });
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
    setError("");

    const submitData = {
      id: parseInt(id),
      ...formData,
      price: formData.price === "" ? "0.00" : formData.price,
    };

    try {
      const response = await fetch("http://localhost:8080/api/update_listing.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(submitData),
      });

      const data = await response.json();

      if (data.success) {
        alert("Listing updated successfully!");
        navigate("/manage");
      } else {
        setError(data.error || "Failed to update listing");
      }
    } catch (err) {
      setError("Error connecting to server: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <h2>Loading...</h2>;

  return (
    <div style={{ padding: "20px", fontFamily: "Arial", maxWidth: "600px", margin: "0 auto" }}>
      <h1>Edit Listing</h1>

      {error && (
        <div
          style={{
            backgroundColor: "#f8d7da",
            color: "#721c24",
            padding: "12px",
            borderRadius: "8px",
            marginBottom: "20px",
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
        <div>
          <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>
            Title *
          </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            style={{
              width: "100%",
              padding: "10px",
              fontSize: "16px",
              border: "1px solid #ddd",
              borderRadius: "5px",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>
            Description *
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
            rows="4"
            style={{
              width: "100%",
              padding: "10px",
              fontSize: "16px",
              border: "1px solid #ddd",
              borderRadius: "5px",
              resize: "vertical",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>
            Price ($) <span style={{ color: "#666", fontWeight: "normal" }}>(leave blank for free)</span>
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
              width: "100%",
              padding: "10px",
              fontSize: "16px",
              border: "1px solid #ddd",
              borderRadius: "5px",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>
            Campus Location *
          </label>
          <select
            name="campus_location"
            value={formData.campus_location}
            onChange={handleChange}
            required
            style={{
              width: "100%",
              padding: "10px",
              fontSize: "16px",
              border: "1px solid #ddd",
              borderRadius: "5px",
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

        <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              flex: 1,
              backgroundColor: submitting ? "#ccc" : "#28a745",
              color: "white",
              padding: "12px",
              fontSize: "16px",
              fontWeight: "bold",
              border: "none",
              borderRadius: "8px",
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            {submitting ? "Updating..." : "Update Listing"}
          </button>

          <Link
            to="/manage"
            style={{
              flex: 1,
              backgroundColor: "#6c757d",
              color: "white",
              padding: "12px",
              fontSize: "16px",
              fontWeight: "bold",
              textAlign: "center",
              textDecoration: "none",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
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

  useEffect(() => {
    fetch(`http://localhost:8080/api/listings.php?id=${id}`)
      .then((res) => res.json())
      .then((data) => setListing(data));
  }, [id]);

  if (!listing) return <p>Loading...</p>;
  if (listing.error) return <p>{listing.error}</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h2>{listing.title}</h2>
      <p><strong>Price:</strong> {parseFloat(listing.price) === 0 ? "Free" : `$${listing.price}`}</p>
      <p>{listing.description}</p>
      <p><strong>Location:</strong> {listing.campus_location}</p>
      <Link to="/">⬅ Back to Listings</Link>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<RequireAuth><Listings /></RequireAuth>} />
        <Route path="/create" element={<RequireAuth><CreateListing /></RequireAuth>} />
        <Route path="/manage" element={<RequireAuth><ManageListings /></RequireAuth>} />
        <Route path="/edit/:id" element={<RequireAuth><EditListing /></RequireAuth>} />
        <Route path="/listing/:id" element={<RequireAuth><ListingDetail /></RequireAuth>} />
      </Routes>
    </Router>
  );
}
