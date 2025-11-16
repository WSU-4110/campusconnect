import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Listings() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [filteredListings, setFilteredListings] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search and filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [priceRange, setPriceRange] = useState({ min: "", max: "" });
  const [showFreeOnly, setShowFreeOnly] = useState(false);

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
        setFilteredListings(filtered);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching listings:", err);
        setLoading(false);
      });
  }, [user]);

  // Filter listings whenever search criteria change
  useEffect(() => {
    let filtered = [...listings];

    // Search by keyword (title or description)
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.title.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query)
      );
    }

    // Filter by location
    if (selectedLocation !== "") {
      filtered = filtered.filter(
        (item) => item.campus_location === selectedLocation
      );
    }

    // Filter by price range
    if (showFreeOnly) {
      filtered = filtered.filter((item) => parseFloat(item.price) === 0);
    } else {
      if (priceRange.min !== "") {
        filtered = filtered.filter(
          (item) => parseFloat(item.price) >= parseFloat(priceRange.min)
        );
      }
      if (priceRange.max !== "") {
        filtered = filtered.filter(
          (item) => parseFloat(item.price) <= parseFloat(priceRange.max)
        );
      }
    }

    setFilteredListings(filtered);
  }, [searchQuery, selectedLocation, priceRange, showFreeOnly, listings]);

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedLocation("");
    setPriceRange({ min: "", max: "" });
    setShowFreeOnly(false);
  };

  if (loading) return <h2 style={loadingText}>Loading listings...</h2>;

  return (
    <div style={pageContainer}>
      {/* Sidebar Filter */}
      <aside style={sidebar}>
        <div style={sidebarContent}>
          <h2 style={sidebarTitle}>Filters</h2>

          {/* Search Input */}
          <div style={filterSection}>
            <label style={filterLabel}>Search</label>
            <input
              type="text"
              placeholder="Search CampusConnect..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={textInput}
            />
          </div>

          {/* Location Filter */}
          <div style={filterSection}>
            <label style={filterLabel}>Location</label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              style={selectInput}
            >
              <option value="">All Locations</option>
              <option value="Main Campus">Main Campus</option>
              <option value="North Campus">North Campus</option>
              <option value="South Campus">South Campus</option>
              <option value="East Campus">East Campus</option>
              <option value="West Campus">West Campus</option>
            </select>
          </div>

          {/* Price Range Filter */}
          <div style={filterSection}>
            <label style={filterLabel}>Price Range</label>
            <div style={priceInputsContainer}>
              <input
                type="number"
                placeholder="Min $"
                value={priceRange.min}
                onChange={(e) =>
                  setPriceRange({ ...priceRange, min: e.target.value })
                }
                disabled={showFreeOnly}
                style={{
                  ...priceInput,
                  opacity: showFreeOnly ? 0.5 : 1,
                  cursor: showFreeOnly ? "not-allowed" : "text",
                }}
                min="0"
              />
              <span style={priceSeparator}>-</span>
              <input
                type="number"
                placeholder="Max $"
                value={priceRange.max}
                onChange={(e) =>
                  setPriceRange({ ...priceRange, max: e.target.value })
                }
                disabled={showFreeOnly}
                style={{
                  ...priceInput,
                  opacity: showFreeOnly ? 0.5 : 1,
                  cursor: showFreeOnly ? "not-allowed" : "text",
                }}
                min="0"
              />
            </div>
          </div>

          {/* Free Only Checkbox */}
          <div style={filterSection}>
            <label style={checkboxLabel}>
              <input
                type="checkbox"
                checked={showFreeOnly}
                onChange={(e) => setShowFreeOnly(e.target.checked)}
                style={checkbox}
              />
              <span style={checkboxText}>Free Items Only</span>
            </label>
          </div>

          <div style={divider}></div>

          {/* Results Count */}
          <div style={resultsCount}>
            <strong>{filteredListings.length}</strong> of <strong>{listings.length}</strong> listings
          </div>

          {/* Clear Filters Button */}
          <button onClick={handleClearFilters} style={clearButton}>
            Clear All Filters
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main style={mainContent}>
        {filteredListings.length === 0 ? (
          <div style={emptyContainer}>
            <h2>No listings found</h2>
            <p style={{ color: "#6b7280", marginBottom: "20px" }}>
              {listings.length === 0
                ? "Crickets......"
                : "Try adjusting your search filters"}
            </p>
            {(searchQuery || selectedLocation || priceRange.min || priceRange.max || showFreeOnly) && (
              <button onClick={handleClearFilters} style={clearFiltersEmptyButton}>
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          <div style={gridContainer}>
            {filteredListings.map((item) => (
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
        )}
      </main>
    </div>
  );
}

// Layout Styles
const pageContainer = {
  display: "flex",
  gap: "0",
  minHeight: "100vh",
  backgroundColor: "#f9fafb",
};

const sidebar = {
  width: "280px",
  backgroundColor: "#ffffff",
  borderRight: "1px solid #e5e7eb",
  padding: "30px 20px",
  position: "fixed",
  top: "0",
  left: "0",
  bottom: "0",
  height: "100vh",
  overflowY: "auto",
  zIndex: 10,
};

const sidebarContent = {
  display: "flex",
  flexDirection: "column",
  gap: "20px",
};

const sidebarTitle = {
  fontSize: "24px",
  fontWeight: "700",
  color: "#111827",
  margin: "0 0 10px 0",
};

const filterSection = {
  display: "flex",
  flexDirection: "column",
  gap: "8px",
};

const filterLabel = {
  fontSize: "14px",
  fontWeight: "600",
  color: "#374151",
  textTransform: "uppercase",
  letterSpacing: "0.5px",
};

const textInput = {
  width: "100%",
  padding: "10px 12px",
  fontSize: "15px",
  border: "2px solid #e5e7eb",
  borderRadius: "8px",
  outline: "none",
  transition: "border-color 0.2s ease",
  boxSizing: "border-box",
};

const selectInput = {
  width: "100%",
  padding: "10px 12px",
  fontSize: "15px",
  border: "2px solid #e5e7eb",
  borderRadius: "8px",
  outline: "none",
  backgroundColor: "#ffffff",
  cursor: "pointer",
  transition: "border-color 0.2s ease",
  boxSizing: "border-box",
};

const priceInputsContainer = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
};

const priceInput = {
  width: "100%",
  padding: "10px 12px",
  fontSize: "15px",
  border: "2px solid #e5e7eb",
  borderRadius: "8px",
  outline: "none",
  transition: "border-color 0.2s ease",
  boxSizing: "border-box",
};

const priceSeparator = {
  color: "#6b7280",
  fontWeight: "600",
  fontSize: "18px",
};

const checkboxLabel = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  cursor: "pointer",
  padding: "8px 0",
};

const checkbox = {
  width: "18px",
  height: "18px",
  cursor: "pointer",
  accentColor: "#7c3aed",
};

const checkboxText = {
  color: "#374151",
  fontSize: "15px",
  fontWeight: "500",
};

const divider = {
  height: "1px",
  backgroundColor: "#e5e7eb",
  margin: "10px 0",
};

const resultsCount = {
  fontSize: "14px",
  color: "#6b7280",
  textAlign: "center",
  padding: "10px",
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
};

const clearButton = {
  width: "100%",
  padding: "12px 20px",
  backgroundColor: "#7c3aed",
  color: "#ffffff",
  border: "none",
  borderRadius: "8px",
  fontSize: "14px",
  fontWeight: "600",
  cursor: "pointer",
  transition: "background-color 0.2s ease",
};

const mainContent = {
  flex: 1,
  padding: "30px 40px 30px 60px",
  marginLeft: "280px",
  minHeight: "100vh",
};

const clearFiltersEmptyButton = {
  padding: "12px 24px",
  backgroundColor: "#7c3aed",
  color: "#ffffff",
  border: "none",
  borderRadius: "8px",
  fontSize: "15px",
  fontWeight: "600",
  cursor: "pointer",
  transition: "all 0.3s ease",
};

// Grid and Card Styles
const gridContainer = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
  gap: "24px",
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
  display: "flex",
  flexDirection: "column",
  minHeight: "130px",
  maxHeight: "130px",
};

const title = {
  fontSize: "18px",
  fontWeight: "600",
  marginBottom: "4px",
  textOverflow: "ellipsis",
};

const price = {
  color: "#16a34a",
  fontWeight: "700",
  marginBottom: "4px",
};

const desc = {
  fontSize: "14px",
  color: "#727e8fff",
  display: "-webkit-box",
  WebkitLineClamp: 3,
  WebkitBoxOrient: "vertical",
  lineHeight: "1.5",
};

const loadingText = {
  textAlign: "center",
  padding: "40px",
  fontSize: "18px",
};

const emptyContainer = {
  textAlign: "center",
  padding: "60px 20px",
};