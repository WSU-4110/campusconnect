import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Listings() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:8080/api/listings.php")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        // filter out listings without image_url
        const filtered = (data.data || data || []).filter(
          (item) => {
            const hasImage = item.image_url && item.image_url.trim() !== "";
            const isNotCurrentUser = !user || item.user_id !== user.uid;
            return hasImage && isNotCurrentUser;
          }
        );
        setListings(filtered);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching listings:", err);
        setLoading(false);
      });
  }, [user]);

  if (loading) return <h2 style={loadingText}>Loading listings...</h2>;

  if (listings.length === 0)
    return (
      <div style={emptyContainer}>
        <h2>No listings available</h2>
        <p style={{ color: "#6b7280" }}>
          Crickets......
        </p>
      </div>
    );

  return (
    <div style={gridContainer}>
      {listings.map((item) => (
        <Link
          to={`/listing/${item.id}`}
          key={item.id}
          style={card}
        >
          {item.image_url && item.image_url.trim() !== "" ? (
            <img
              src={item.image_url}
              alt={item.title}
              style={image}
              onError={(e) => (e.target.style.display = "none")}
            />
          ) : (
            <div style={{
              ...image,
              backgroundColor: "#f3f4f6",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#9ca3af",
              fontSize: "0.875rem"
            }}>
              No Image
            </div>
          )}
          <div style={cardContent}>
            <h3 style={title}>{item.title}</h3>
            <p style={price}>
              {parseFloat(item.price) === 0 ? "Free" : `$${item.price}`}
            </p>
            <p style={desc}>{item.description}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

const gridContainer = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
  gap: "24px",
  padding: "40px",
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
};

card[":hover"] = {
  transform: "translateY(-4px)",
  boxShadow: "0 6px 16px rgba(0,0,0,0.15)",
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