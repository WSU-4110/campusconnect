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
      <h1>CampusConnect Marketplace</h1>
      {listings.length === 0 ? (
        <p>No listings found.</p>
      ) : (
        <ul>
          {listings.map((item) => (
            <li key={item.id}>
              <strong>{item.title}</strong> — ${item.price} <br />
              <small>{item.description}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;
