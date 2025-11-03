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
    fetch(`http://localhost:8080/api/listings.php?mine=true&user_id=${uid}`)
      .then((res) => res.json())
      .then((data) => {
        setListings(data.data || []);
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
    <div style={{ padding: "20px", fontFamily: "Arial" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1>My Listings</h1>
        <Link
          to="/"
          style={{
            backgroundColor: "#3761E2",
            color: "white",
            padding: "12px 24px",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: "bold",
          }}
        >
          + Create New Listing
        </Link>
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
                padding: "20px",
                backgroundColor: "white",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                <div style={{ flex: 1 }}>
                  <h3>{item.title}</h3>
                  <p style={{ fontWeight: "bold", color: "#2c7" }}>
                    {parseFloat(item.price) === 0 ? "Free" : `$${item.price}`}
                  </p>
                  <p>{item.description}</p>
                  <p style={{ color: "#888" }}>
                    <strong>Location:</strong> {item.campus_location}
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