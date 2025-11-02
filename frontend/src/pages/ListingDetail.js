import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

export default function ListingDetail() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);

  useEffect(() => {
    fetch(`http://localhost:8080/api/listings.php?id=${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setListing(data.data);
        } else {
          setListing({ error: data.error || 'Listing not found' });
        }
      })
      .catch((err) => {
        console.error('Error fetching listing:', err);
        setListing({ error: 'Failed to load listing' });
      });
  }, [id]);

  if (!listing) return <p>Loading...</p>;
  if (listing.error) return <p>{listing.error}</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h2>{listing.title}</h2>
      <p><strong>Price:</strong> {parseFloat(listing.price) === 0 ? "Free" : `$${listing.price}`}</p>
      <p>{listing.description}</p>
      <p><strong>Location:</strong> {listing.campus_location}</p>
      <Link to="/">⬅ Back to Listings</Link>
    </div>
  );
}