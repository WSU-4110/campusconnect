import React, { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

const CAMPUS_CENTER = [42.3578155, -83.0728406];

const campusLocationCoords = {
  "Main Campus": { lat: 42.3578155, lng: -83.0728406 },
  "North Campus": { lat: 42.357, lng: -83.072 },
  "South Campus": { lat: 42.3568, lng: -83.071 },
  "East Campus": { lat: 42.359, lng: -83.0671 },
  "West Campus": { lat: 42.3566, lng: -83.0719 },
};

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

  // ======================================================
  // FETCH LISTINGS + DEBUG: FIND MISSING CAMPUS LOCATIONS
  // ======================================================
  useEffect(() => {
    fetch("http://localhost:8080/backend/api/listings.php")
      .then((res) => res.json())
      .then((data) => {
        console.log("Fetched Listings:", data.data);

        if (data.success && Array.isArray(data.data)) {
          setListings(data.data);

          // DEBUG — Check if any listing has missing/blank campus_location
          const missingCampus = data.data.filter(
            (l) => !l.campus_location || !l.campus_location.trim()
          );

          if (missingCampus.length > 0) {
            console.warn("⚠️ Listings missing campus_location:", missingCampus);
          } else {
            console.log("✅ All listings have valid campus_location.");
          }
        } else {
          console.warn("Unexpected listings API shape:", data);
          setListings([]);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch listings:", err);
        setListings([]);
      })
      .finally(() => setLoading(false));
  }, []);

  // ======================================================
  // GROUP LISTINGS BY RAW (trimmed) LOCATION VALUE
  // ======================================================
  const groupedByLocation = useMemo(() => {
    const groups = {};

    for (const listing of listings) {
      const loc = (listing.campus_location || "").trim();
      if (!groups[loc]) groups[loc] = [];
      groups[loc].push(listing);
    }

    console.log("Grouped By:", groups);
    return groups;
  }, [listings]);

  // ======================================================
  // FETCH LISTINGS FOR THE SELECTED MARKER LOCATION
  // ======================================================
  const listingsForSelectedLocation = useMemo(() => {
    if (!selectedLocation) return [];

    const normalized = selectedLocation.trim().toLowerCase();

    for (const [key, list] of Object.entries(groupedByLocation)) {
      if (key.trim().toLowerCase() === normalized) {
        return list;
      }
    }

    return [];
  }, [selectedLocation, groupedByLocation]);

  return (
    <div
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "40px 24px",
        fontFamily: "Inter, system-ui, sans-serif",
        height: "calc(100vh - 80px)",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      {/* HEADER */}
      <div style={{ marginBottom: "16px" }}>
        <h1 style={{ fontSize: "32px", fontWeight: 700 }}>Map View</h1>
        <p style={{ color: "#6b7280" }}>
          Explore campus listings on an interactive map. Click a marker to view listings in that area.
        </p>
      </div>

      <div style={{ display: "flex", gap: "16px", flex: 1 }}>
        {/* ===========================
            MAP
        ============================ */}
        <div
          style={{
            flex: 2,
            borderRadius: "16px",
            overflow: "hidden",
            border: "1px solid #e5e7eb",
          }}
        >
          <MapContainer center={CAMPUS_CENTER} zoom={16} style={{ height: "100%" }}>
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* MARKERS FOR ALL CAMPUS ZONES */}
            {Object.entries(campusLocationCoords).map(([locationName, coords]) => {
              const normalizedName = locationName.trim().toLowerCase();
              let count = 0;

              for (const [key, list] of Object.entries(groupedByLocation)) {
                if (key.trim().toLowerCase() === normalizedName) {
                  count = list.length;
                  break;
                }
              }

              return (
                <Marker
                  key={locationName}
                  position={[coords.lat, coords.lng]}
                  icon={createCountIcon(count)}
                  eventHandlers={{
                    click: () => {
                      console.log("Clicked:", locationName);
                      setSelectedLocation(locationName);
                    },
                  }}
                >
                  <Popup>
                    <strong>{locationName}</strong>
                    <br />
                    {count} listing{count !== 1 ? "s" : ""}
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>

        {/* ===========================
            SIDEBAR
        ============================ */}
        <div
          style={{
            flex: 1,
            border: "1px solid #e5e7eb",
            borderRadius: "16px",
            padding: "16px",
            overflowY: "auto",
            background: "#f9fafb",
          }}
        >
          {loading && <p>Loading listings…</p>}

          {!loading && !selectedLocation && (
            <p>Click a marker to view listings in that area.</p>
          )}

          {!loading && selectedLocation && (
            <>
              <h2>{selectedLocation}</h2>
              <p>
                {listingsForSelectedLocation.length} listing
                {listingsForSelectedLocation.length !== 1 ? "s" : ""} available.
              </p>

              {listingsForSelectedLocation.map((listing) => (
                <div
                  key={listing.id}
                  style={{
                    padding: "12px",
                    background: "white",
                    marginBottom: "10px",
                    borderRadius: "12px",
                    border: "1px solid #e5e7eb",
                    cursor: "pointer",
                  }}
                >
                  <strong>{listing.title}</strong>
                  <br />
                  <span style={{ color: "green" }}>${listing.price}</span>
                  <br />
                  <small>{listing.campus_location}</small>
                </div>
              ))}

              {listingsForSelectedLocation.length === 0 && (
                <p>No listings in this area yet.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
