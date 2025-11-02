import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function Listings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:8080/api/listings.php")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setListings(data.data);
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

const buttonStyle = (bg) => ({
  backgroundColor: bg,
  color: "white",
  padding: "12px 24px",
  borderRadius: "8px",
  textDecoration: "none",
  fontWeight: "bold",
  fontSize: "16px"
});

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
  gap: "20px",
  marginTop: "20px"
};

const cardStyle = {
  border: "1px solid #ddd",
  borderRadius: "10px",
  padding: "15px",
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
  backgroundColor: "white",
  textDecoration: "none",
  color: "inherit"
};