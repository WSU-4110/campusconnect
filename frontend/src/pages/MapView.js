import React, { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

// Center of campus (you gave this)
const CAMPUS_CENTER = [42.3578155, -83.0728406];

// Your campus locations + coordinates (kept exactly as you wrote them)
const campusLocationCoords = {
  "Main Campus": { lat: 42.3578155, lng: -83.0728406 },
  "North Campus": { lat: 42.357, lng: -83.072 },
  "South Campus": { lat: 42.3568, lng: -83.071 },
  "East Campus": { lat: 42.359, lng: -83.0671 },
  "West Campus": { lat: 42.3566, lng: -83.0719 },
};

// Simple cluster/count icon (bubble with number)
const createCountIcon = (count) =>
  L.divIcon({
    className: "campus-cluster-icon",
    html: `<div class="cluster-badge">${count}</div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 40],
  });

export default function MapView() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState(null);

  useEffect(() => {
    // Uses your listings.php "all listings" path
    fetch("http://localhost:8080/backend/api/listings.php")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setListings(data.data);
        } else {
          console.warn("Unexpected listings API shape:", data);
          setListings([]);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch listings for map view:", err);
        setListings([]);
      })
      .finally(() => setLoading(false));
  }, []);

  // Group listings by campus_location
  const groupedByLocation = useMemo(() => {
    const groups = {};
    for (const listing of listings) {
      const loc = listing.campus_location || "Unknown";
      if (!groups[loc]) groups[loc] = [];
      groups[loc].push(listing);
    }
    return groups;
  }, [listings]);

  const listingsForSelectedLocation = selectedLocation
    ? groupedByLocation[selectedLocation] || []
    : [];

  return (
    <div
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "40px 24px",
        fontFamily: "Inter, system-ui, sans-serif",
        height: "calc(100vh - 80px)", // leave room for navbar
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: "32px",
              fontWeight: 700,
              color: "#111827",
              marginBottom: "8px",
            }}
          >
            Map View
          </h1>
          <p style={{ color: "#6b7280", fontSize: "16px", maxWidth: "520px" }}>
            Explore campus listings on an interactive map. Each marker shows how
            many listings are in that area — click a marker to see them.
          </p>
        </div>
      </div>

      {/* Map + side panel */}
      <div
        style={{
          flex: 1,
          display: "flex",
          gap: "16px",
          minHeight: "400px",
        }}
      >
        {/* Map */}
        <div
          style={{
            flex: 2,
            borderRadius: "16px",
            overflow: "hidden",
            border: "1px solid #e5e7eb",
            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)",
          }}
        >
          <MapContainer
            center={CAMPUS_CENTER}
            zoom={16}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* One marker per campus location, with count */}
            {Object.entries(groupedByLocation).map(
              ([locationName, locListings]) => {
                const coords = campusLocationCoords[locationName];
                if (!coords) return null; // skip unknown locations

                return (
                  <Marker
                    key={locationName}
                    position={[coords.lat, coords.lng]}
                    icon={createCountIcon(locListings.length)}
                    eventHandlers={{
                      click: () => setSelectedLocation(locationName),
                    }}
                  >
                    <Popup>
                      <strong>{locationName}</strong>
                      <br />
                      {locListings.length} listing
                      {locListings.length !== 1 ? "s" : ""} in this area
                      <br />
                      <small>
                        Click the marker to view them in the side panel.
                      </small>
                    </Popup>
                  </Marker>
                );
              }
            )}
          </MapContainer>
        </div>

        {/* Side panel for selected location */}
        <div
          style={{
            flex: 1,
            borderRadius: "16px",
            border: "1px solid #e5e7eb",
            padding: "16px",
            background: "#f9fafb",
            overflowY: "auto",
          }}
        >
          {loading && <p>Loading listings…</p>}

          {!loading && !selectedLocation && (
            <p style={{ color: "#6b7280" }}>
              Click a marker on the map to see listings in that area.
            </p>
          )}

          {!loading && selectedLocation && (
            <>
              <h2
                style={{
                  fontSize: "20px",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                {selectedLocation}
              </h2>
              <p style={{ color: "#6b7280", marginBottom: "12px" }}>
                {listingsForSelectedLocation.length} listing
                {listingsForSelectedLocation.length !== 1 ? "s" : ""} in this
                area.
              </p>

              {listingsForSelectedLocation.map((listing) => (
                <div
                  key={listing.id}
                  style={{
                    borderRadius: "12px",
                    padding: "12px",
                    marginBottom: "10px",
                    background: "white",
                    border: "1px solid #e5e7eb",
                    cursor: "pointer",
                  }}
                  onClick={() => {
                    // TODO: navigate to listing detail if you have a route for it
                    console.log("Clicked listing", listing.id);
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "4px",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "15px",
                        color: "#111827",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: "220px",
                      }}
                    >
                      {listing.title}
                    </strong>
                    {listing.price && (
                      <span
                        style={{
                          fontWeight: 600,
                          color: "#16a34a",
                          marginLeft: "8px",
                          fontSize: "14px",
                        }}
                      >
                        ${listing.price}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: "12px", color: "#6b7280" }}>
                    {listing.campus_location}
                  </div>
                </div>
              ))}

              {!loading &&
                selectedLocation &&
                listingsForSelectedLocation.length === 0 && (
                  <p style={{ color: "#6b7280" }}>
                    No listings in this area yet.
                  </p>
                )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
