import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function ManageListings() {
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const currentUserId = 1; // Default user for now

  useEffect(() => {
    fetchUserListings();
  }, []);

  const fetchUserListings = () => {
    fetch(`http://localhost:8080/api/listings.php`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          // Filter by user_id client-side (API should use scope=mine with auth)
          const userListings = data.data.filter(listing => listing.user_id == currentUserId);
          setListings(userListings);
        } else {
          console.error("Failed to load listings:", data.error || "Unknown error");
          setListings([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching listings:", err);
        setListings([]);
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