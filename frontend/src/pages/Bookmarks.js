import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Bookmarks() {
  const { user } = useAuth();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;

    fetch(`http://localhost:8080/api/get_bookmarks.php?user_id=${user.uid}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setBookmarks(data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Error loading bookmarks:", err);
        setLoading(false);
      });
  }, [user]);

  const grid = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
    gap: "20px",
    marginTop: "20px"
  };

  const card = {
    backgroundColor: "white",
    borderRadius: "12px",
    padding: "14px",
    boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
    textDecoration: "none",
    color: "#1a202c",
    transition: "0.2s ease"
  };

  const imgStyle = {
    width: "100%",
    height: "180px",
    borderRadius: "10px",
    objectFit: "cover",
    backgroundColor: "#e5e7eb",
    marginBottom: "12px"
  };

  const emptyState = {
    marginTop: "40px",
    fontSize: "1.1rem",
    color: "#6b7280",
    textAlign: "center"
  };

  return (
    <div style={{ padding: "20px 40px" }}>
      <h1 style={{ fontSize: "2rem", fontWeight: "700", marginBottom: "10px" }}>
        Your Bookmarked Listings
      </h1>

      {loading ? (
        <p>Loading bookmarks...</p>
      ) : bookmarks.length === 0 ? (
        <div style={emptyState}>
          <p>You haven't bookmarked anything yet.</p>
          <Link to="/listings" style={{ color: "#2563eb", fontWeight: "600" }}>
            Browse Listings →
          </Link>
        </div>
      ) : (
        <div style={grid}>
          {bookmarks.map((listing) => (
            <Link key={listing.id} to={`/listing/${listing.id}`} style={card}>
              {listing.image_url ? (
                <img src={listing.image_url} alt={listing.title} style={imgStyle} />
              ) : (
                <div style={{
                  ...imgStyle,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  color: "#555"
                }}>
                  No Image
                </div>
              )}

              <h3 style={{ fontSize: "1.1rem", fontWeight: "600", marginBottom: "6px" }}>
                {listing.title}
              </h3>

              <p style={{ fontWeight: "500", marginBottom: "6px" }}>
                {parseFloat(listing.price) === 0 ? "Free" : `$${listing.price}`}
              </p>

              <p style={{ fontSize: "0.85rem", color: "#6b7280" }}>
                {listing.status}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
