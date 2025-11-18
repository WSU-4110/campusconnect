import React, { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ref, deleteObject } from "firebase/storage";
import { storage } from "../firebase";

export default function ListingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [listing, setListing] = useState(null);
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    fetch(`http://localhost:8080/api/listings.php?id=${id}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data.error) {
          setListing({ error: data.error });
        } else {
          setListing(data);
        }
      })
      .catch((err) => {
        console.error("Error fetching listing:", err);
        setListing({ error: "Failed to load listing" });
      });
  }, [id]);

  useEffect(() => {
    if (!user) return;
    fetch(`http://localhost:8080/api/is_bookmarked.php?user_id=${user.uid}&listing_id=${id}`)
      .then(res => res.json())
      .then(data => {
        if (data.bookmarked !== undefined) {
          setBookmarked(data.bookmarked);
        }
      })
      .catch(() => {});
  }, [user, id]);

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this listing?")) {
      return;
    }

    try {
      if (listing.image_url) {
        try { // Delete image from firebase
          const imageUrl = listing.image_url;
          const baseUrl = "https://firebasestorage.googleapis.com/v0/b/";
          
          if (imageUrl.startsWith(baseUrl)) {
            const pathStart = imageUrl.indexOf("/o/") + 3;
            const pathEnd = imageUrl.indexOf("?");
            const filePath = decodeURIComponent(imageUrl.substring(pathStart, pathEnd));
            
            const imageRef = ref(storage, filePath);
            await deleteObject(imageRef);
            console.log("Image deleted from Firebase Storage");
          }
        } catch (imgError) {
          console.warn("Failed to delete image from storage:", imgError);
        }
      }

      const response = await fetch("http://localhost:8080/api/delete_listing.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: parseInt(id), user_id: user.uid }),
      });

      const data = await response.json();

      if (data.success) {
        alert("Listing deleted successfully!");
        navigate("/my-listings");
      } else {
        alert("Failed to delete listing: " + (data.error || "Unknown error"));
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Error deleting listing. Please try again.");
    }
  };

  const handleBookmarkToggle = () => {
    if (!user) {
      alert("Please sign in to bookmark listings.");
      return;
    }

    fetch("http://localhost:8080/api/toggle_bookmark.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.uid, listing_id: id })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setBookmarked(data.bookmarked);
        }
      })
      .catch(err => console.error("Bookmark toggle failed:", err));
  };

  if (!listing)
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "80vh", fontSize: "1.2rem", color: "#555" }}>
        <div style={{ textAlign: "center" }}>
          <div className="spinner" style={{ margin: "0 auto 10px", width: 40, height: 40, border: "4px solid #ccc", borderTop: "4px solid #3498db", borderRadius: "50%", animation: "spin 1s linear infinite" }}></div>
          Loading...
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );

  if (listing.error)
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "80vh", color: "#c0392b", fontSize: "1.3rem", fontWeight: "600" }}>
        {listing.error}
      </div>
    );

  const isOwner = user && listing.user_id && user.uid === listing.user_id;
  const isModerator = user && user.moderator === 1;

  return (
    <div style={{ maxWidth: 1100, margin: "40px auto", padding: "0 20px" }}>
      <div style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.08)", borderRadius: 16, overflow: "hidden", backgroundColor: "#fff" }}>
        <div style={{ display: "flex", flexDirection: "row", minHeight: 500 }}>
          {/* Left side - Content */}
          <div style={{ flex: 1, padding: "40px 36px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h2 style={{ fontSize: "2.25rem", fontWeight: "700", color: "#1a202c", lineHeight: 1.2, margin: 0 }}>
                  {listing.title}
                </h2>

                {/* Bookmark Button */}
                <button
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    backgroundColor: bookmarked ? "#fde68a" : "#fef3c7",
                    border: "2px solid #fbbf24",
                    cursor: "pointer",
                    fontSize: "0.95rem",
                    fontWeight: "600",
                    padding: "10px 18px",
                    borderRadius: "10px",
                    color: "#92400e",
                    transition: "all 0.3s ease",
                    boxShadow: "0 2px 8px rgba(251, 191, 36, 0.15)"
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.backgroundColor = "#fde68a";
                    e.currentTarget.style.borderColor = "#f59e0b";
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = "0 4px 12px rgba(251, 191, 36, 0.3)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.backgroundColor = bookmarked ? "#fde68a" : "#fef3c7";
                    e.currentTarget.style.borderColor = "#fbbf24";
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 2px 8px rgba(251, 191, 36, 0.15)";
                  }}
                  onClick={handleBookmarkToggle}
                >
                  <span style={{ fontSize: "1.2rem" }}>{bookmarked ? "⭐" : "☆"}</span>
                  <span>{bookmarked ? "Bookmarked" : "Bookmark"}</span>
                </button>
              </div>

              <div style={{ 
                display: "inline-block",
                padding: "8px 16px",
                backgroundColor: parseFloat(listing.price) === 0 ? "#d1fae5" : "#fff7ed",
                borderRadius: 8,
                marginBottom: 24
              }}>
                <p style={{ 
                  fontSize: "1.5rem", 
                  fontWeight: "700", 
                  margin: 0,
                  color: parseFloat(listing.price) === 0 ? "#059669" : "#ea580c"
                }}>
                  {parseFloat(listing.price) === 0 ? "Free" : `$${listing.price}`}
                </p>
              </div>

              <section style={{ 
                marginBottom: 28, 
                lineHeight: 1.7, 
                color: "#4a5568", 
                fontSize: "1.05rem",
                borderLeft: "3px solid #e2e8f0",
                paddingLeft: 16
              }}>
                {listing.description}
              </section>

              <div style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: 8,
                padding: "12px 16px",
                backgroundColor: "#f7fafc",
                borderRadius: 8,
                marginBottom: 20
              }}>
                <span style={{ fontSize: "1.2rem" }}>📍</span>
                <div>
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#718096", fontWeight: "500" }}>Location</p>
                  <p style={{ margin: 0, fontWeight: "600", color: "#2d3748", fontSize: "1rem" }}>
                    {listing.campus_location}
                  </p>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12 }}>

              <Link
                to={isOwner ? "/my-listings" : "/"}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "12px 28px",
                  backgroundColor: "#3b82f6",
                  color: "#fff",
                  borderRadius: 10,
                  textDecoration: "none",
                  fontWeight: "600",
                  fontSize: "1rem",
                  boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)",
                  transition: "all 0.3s ease",
                  width: "fit-content"
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.backgroundColor = "#2563eb";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "0 6px 16px rgba(59, 130, 246, 0.4)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.backgroundColor = "#3b82f6";
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.3)";
                }}
              >
                <span>←</span> {isOwner ? "Back to My Listings" : "Back to Listings"}
              </Link>

              {(isOwner || isModerator) && (
                <>
                <Link
                  to={`/edit/${id}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "12px 28px",
                    backgroundColor: "#f59e0b",
                    color: "#fff",
                    borderRadius: 10,
                    textDecoration: "none",
                    fontWeight: "600",
                    fontSize: "1rem",
                    boxShadow: "0 4px 12px rgba(245, 158, 11, 0.3)",
                    transition: "all 0.3s ease",
                    width: "fit-content"
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.backgroundColor = "#d97706";
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = "0 6px 16px rgba(245, 158, 11, 0.4)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.backgroundColor = "#f59e0b";
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 4px 12px rgba(245, 158, 11, 0.3)";
                  }}
                >
                  Edit Listing
                </Link>

                <button
                    onClick={handleDelete}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "12px 28px",
                      backgroundColor: "#ef4444",
                      color: "#fff",
                      borderRadius: 10,
                      border: "none",
                      fontWeight: "600",
                      fontSize: "1rem",
                      boxShadow: "0 4px 12px rgba(239, 68, 68, 0.3)",
                      transition: "all 0.3s ease",
                      cursor: "pointer",
                      width: "fit-content"
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.backgroundColor = "#dc2626";
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.boxShadow = "0 6px 16px rgba(239, 68, 68, 0.4)";
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.backgroundColor = "#ef4444";
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "0 4px 12px rgba(239, 68, 68, 0.3)";
                    }}
                  >
                    Delete Listing
                  </button>
                </>
              )}

              {user && !isOwner && (
                <button
                  onClick={() => {
                    navigate(`/messages?listing_id=${listing.id}&seller_id=${listing.user_id}`);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "12px 28px",
                    backgroundColor: "#16a34a",
                    color: "#fff",
                    borderRadius: 10,
                    border: "none",
                    fontWeight: "600",
                    fontSize: "1rem",
                    boxShadow: "0 4px 12px rgba(22, 163, 74, 0.3)",
                    transition: "all 0.3s ease",
                    cursor: "pointer",
                    width: "fit-content"
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.backgroundColor = "#15803d";
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = "0 6px 16px rgba(22, 163, 74, 0.4)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.backgroundColor = "#16a34a";
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 4px 12px rgba(22, 163, 74, 0.3)";
                  }}
                >
                  Message Seller
                </button>
              )}
            </div>
          </div>

          {/* Right side - Image */}
          {listing.image_url && (
            <div style={{ 
              flex: 1, 
              minHeight: 500,
              backgroundColor: "#f8fafc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 20
            }}>
              <img
                src={listing.image_url}
                alt={listing.title}
                style={{ 
                  width: "100%", 
                  height: "100%", 
                  objectFit: "cover", 
                  borderRadius: 12,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.12)"
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}