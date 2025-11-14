import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext"; // ✅ import AuthContext

export default function ManageListings() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth(); // ✅ get current user
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user) {
      fetchUserListings(user.uid);
    }
  }, [authLoading, user]);

  const fetchUserListings = (uid) => {
    fetch(`http://localhost:8080/api/listings.php?user_id=${uid}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        const listingsArray = (data.success && data.data) ? data.data : (Array.isArray(data) ? data : (data.data || []));
        setListings(listingsArray);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching listings:", err);
        setLoading(false);
      });
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

    try {
      const response = await fetch(`http://localhost:8080/api/delete_listing.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        alert("Listing deleted successfully!");
        fetchUserListings(user.uid);
      } else {
        alert("Failed to delete listing: " + (data.error || "Unknown error"));
      }
    } catch (err) {
      alert("Error connecting to server: " + err.message);
    }
  };

  if (authLoading || loading) return <h2>Loading...</h2>;

  if (!user) {
    return (
      <div style={{ textAlign: "center", padding: "50px" }}>
        <h2>Please log in to view your listings.</h2>
        <Link to="/login" style={{ color: "#007bff", textDecoration: "none" }}>
          Go to Login
        </Link>
      </div>
    );
  }

  return (
  <div style={{ padding: "40px 20px", fontFamily: "Arial", maxWidth: "1200px", margin: "0 auto" }}>
    <div style={{ marginBottom: "30px" }}>
      <h1 style={{ margin: 0, fontSize: "32px", fontWeight: "700", color: "#111827" }}>My Listings</h1>
    </div>

      {listings.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px" }}>
          <p style={{ fontSize: "18px", color: "#666" }}>You haven’t created any listings yet.</p>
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
              backgroundColor: "white",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "row",
            }}
          >
            {/* Image Section */}
            {item.image_url && (
              <div style={{ 
                width: "200px", 
                minHeight: "200px",
                flexShrink: 0 
              }}>
                <img
                  src={item.image_url}
                  alt={item.title}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                  onError={(e) => {
                    e.target.style.display = "none";
                    e.target.parentElement.style.display = "none";
                  }}
                />
              </div>
            )}

            {/* Content Section */}
            <div style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              alignItems: "start",
              flex: 1,
              padding: "20px"
            }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ marginTop: 0 }}>{item.title}</h3>
                <p style={{ fontWeight: "bold", color: "#16a34a", fontSize: "18px" }}>
                  {parseFloat(item.price) === 0 ? "Free" : `$${item.price}`}
                </p>
                <p style={{ color: "#4b5563", marginBottom: "8px" }}>{item.description}</p>
                <p style={{ color: "#888", fontSize: "14px" }}>
                  <strong>📍 Location:</strong> {item.campus_location}
                </p>
              </div>

              {/* Action Buttons */}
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
                    transition: "background-color 0.2s ease",
                  }}
                  onMouseOver={(e) => (e.target.style.backgroundColor = "#ffb300")}
                  onMouseOut={(e) => (e.target.style.backgroundColor = "#ffc107")}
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
                    transition: "background-color 0.2s ease",
                  }}
                  onMouseOver={(e) => (e.target.style.backgroundColor = "#c82333")}
                  onMouseOut={(e) => (e.target.style.backgroundColor = "#dc3545")}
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