import React, { useEffect, useState } from "react";

function App() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:8080/api/listings.php")
      .then((res) => res.json())
      .then((data) => {
        setListings(data.data || []);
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
    <h1>CampusConnect Marketplace!</h1>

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
          <div
            key={item.id}
            style={{
              border: "1px solid #ddd",
              borderRadius: "10px",
              padding: "15px",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
              backgroundColor: "white",
            }}
          >
            <h3 style={{ margin: "0 0 10px 0" }}>{item.title}</h3>
            <p style={{ fontWeight: "bold", color: "#2c7" }}>${item.price}</p>
            <p style={{ color: "#555", fontSize: "14px" }}>
              {item.description}
            </p>
          </div>
        ))}
      </div>
    )}
  </div>
);



}

export default App;
