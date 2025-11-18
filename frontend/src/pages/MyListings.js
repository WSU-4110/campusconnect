import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function MyListings() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch(`http://localhost:8080/api/listings.php?user_id=${user.uid}`)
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
        console.error("Error fetching user listings:", err);
        setLoading(false);
      });
  }, [user]);

  if (loading) return <h2 style={loadingText}>Loading your listings...</h2>;

  if (listings.length === 0)
    return (
      <div style={emptyContainer}>
        <h2>No listings found</h2>
        <p style={{ color: "#6b7280" }}>
          You haven't created any listings yet.
        </p>
        <Link to="/create" style={createBtn}>+ Create a Listing</Link>
      </div>
    );

  return (
    <div style={pageContainer}>
      <div style={headerBar}>
        <h2 style={headerTitle}>My Listings</h2>
        <span style={listingCount}>{listings.length} {listings.length === 1 ? 'listing' : 'listings'}</span>
      </div>

      <div style={listContainer}>
        {listings.map((item) => (
          <Link
            key={item.id}
            to={`/listing/${item.id}`}
            style={horizontalBar}
          >
            {/* Image Section */}
            {item.image_url && (
              <div style={imageContainer}>
                <img
                  src={item.image_url}
                  alt={item.title}
                  style={image}
                  onError={(e) => {
                    e.target.style.display = "none";
                    e.target.parentElement.style.display = "none";
                  }}
                />
              </div>
            )}

            {/* Content Section */}
            <div style={contentSection}>
              <div style={textContent}>
                <h3 style={title}>{item.title}</h3>
                <p style={price}>
                  {parseFloat(item.price) === 0 ? "Free" : `$${item.price}`}
                </p>
                <p style={description}>{item.description}</p>
                <p style={location}>
                  <strong>📍 Location:</strong> {item.campus_location}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

const pageContainer = {
  padding: "40px 20px",
  fontFamily: "Arial",
  maxWidth: "1200px",
  margin: "0 auto",
};

const headerBar = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "30px",
};

const headerTitle = {
  fontSize: "32px",
  fontWeight: "700",
  margin: 0,
  color: "#111827",
};

const listingCount = {
  fontSize: "16px",
  color: "#6b7280",
  fontWeight: "500",
};

const listContainer = {
  display: "flex",
  flexDirection: "column",
  gap: "15px",
};

const horizontalBar = {
  border: "1px solid #ddd",
  borderRadius: "10px",
  backgroundColor: "white",
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
  overflow: "hidden",
  display: "flex",
  flexDirection: "row",
  transition: "box-shadow 0.2s ease, transform 0.2s ease",
  textDecoration: "none",
  color: "inherit",
  cursor: "pointer",
  height: "200px",
};

const imageContainer = {
  width: "200px",
  height: "200px",
  flexShrink: 0,
};

const image = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
};

const contentSection = {
  display: "flex",
  flex: 1,
  padding: "20px",
};

const textContent = {
  flex: 1,
};

const title = {
  fontSize: "20px",
  fontWeight: "600",
  marginTop: 0,
  marginBottom: "8px",
  color: "#111827",
};

const price = {
  color: "#16a34a",
  fontWeight: "700",
  fontSize: "18px",
  marginBottom: "8px",
};

const description = {
  fontSize: "14px",
  color: "#4b5563",
  marginBottom: "8px",
  lineHeight: "1.5",
  overflow: "hidden",
  display: "-webkit-box",
  WebkitLineClamp: 3,
  WebkitBoxOrient: "vertical",
};

const location = {
  color: "#888",
  fontSize: "14px",
  marginTop: "8px",
};

const loadingText = {
  textAlign: "center",
  padding: "40px",
  fontSize: "18px",
  color: "#6b7280",
};

const emptyContainer = {
  textAlign: "center",
  padding: "60px",
};

const createBtn = {
  display: "inline-block",
  marginTop: "20px",
  backgroundColor: "#2563eb",
  color: "white",
  padding: "10px 20px",
  borderRadius: "8px",
  fontWeight: "600",
  textDecoration: "none",
};