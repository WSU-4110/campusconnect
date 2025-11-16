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

      <div style={gridContainer}>
        {listings.map((item) => (
          <div key={item.id} style={cardWrapper}>
            <Link to={`/listing/${item.id}`} style={card}>
              <img
                src={item.image_url}
                alt={item.title}
                style={image}
                onError={(e) => (e.target.style.display = "none")}
              />
              <div style={cardContent}>
                <h3 style={title}>{item.title}</h3>
                <p style={price}>
                  {parseFloat(item.price) === 0 ? "Free" : `$${item.price}`}
                </p>
                <p style={desc}>{item.description}</p>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

const gridContainer = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
  gap: "24px",
  padding: "40px",
};

const pageContainer = {
  padding: "40px",
};

const headerBar = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "24px",
};

const headerTitle = {
  fontSize: "24px",
  fontWeight: "700",
  margin: 0,
  color: "#111827",
};

const listingCount = {
  fontSize: "16px",
  color: "#6b7280",
};

const cardWrapper = {
  display: "flex",
  flexDirection: "column",
};

const card = {
  display: "flex",
  flexDirection: "column",
  borderRadius: "12px",
  backgroundColor: "white",
  boxShadow: "0 4px 10px rgba(0,0,0,0.08)",
  textDecoration: "none",
  color: "inherit",
  overflow: "hidden",
  transition: "transform 0.2s ease, box-shadow 0.2s ease",
  flex: 1,
};

const image = {
  width: "100%",
  height: "200px",
  objectFit: "cover",
};

const cardContent = {
  padding: "16px",
};

const title = {
  fontSize: "18px",
  fontWeight: "600",
  marginBottom: "6px",
};

const price = {
  color: "#16a34a",
  fontWeight: "700",
  marginBottom: "6px",
};

const desc = {
  fontSize: "14px",
  color: "#4b5563",
};

const loadingText = {
  textAlign: "center",
  padding: "40px",
  fontSize: "18px",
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