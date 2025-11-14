import React from "react";
import { Link, useLocation } from "react-router-dom";
import ProfileMenu from "./ProfileMenu";

export default function Navbar() {
  const location = useLocation();
  const isAuthPage = ["/login", "/signup"].includes(location.pathname);

  if (isAuthPage) return null;

  return (
    <nav
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: "#ffffff",
        borderBottom: "1px solid #e5e7eb",
        padding: "12px 40px",
        boxShadow: "0 2px 10px rgba(0, 0, 0, 0.05)",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}
    >
      {/* Left side - Brand */}
      <Link
        to="/"
        style={{
          textDecoration: "none",
          color: "#111827",
          fontWeight: "700",
          fontSize: "22px",
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        CampusConnect
      </Link>

      {/* Right side - Actions */}
      <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
        <Link
          to="/messages"
          style={{
            backgroundColor: "#7c3aed",
            color: "white",
            padding: "10px 18px",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: "600",
            fontSize: "14px",
            transition: "background-color 0.2s ease",
          }}
          onMouseOver={(e) => (e.target.style.backgroundColor = "#6d28d9")}
          onMouseOut={(e) => (e.target.style.backgroundColor = "#7c3aed")}
        >
          💬 Messages
        </Link>
        <Link
          to="/create"
          style={{
            backgroundColor: "#16a34a",
            color: "white",
            padding: "10px 18px",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: "600",
            fontSize: "14px",
            transition: "background-color 0.2s ease",
          }}
          onMouseOver={(e) => (e.target.style.backgroundColor = "#15803d")}
          onMouseOut={(e) => (e.target.style.backgroundColor = "#16a34a")}
        >
          + Create Listing
        </Link>
        <Link
          to="/manage"
          style={{
            backgroundColor: "#2563eb",
            color: "white",
            padding: "10px 18px",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: "600",
            fontSize: "14px",
            transition: "background-color 0.2s ease",
          }}
          onMouseOver={(e) => (e.target.style.backgroundColor = "#1d4ed8")}
          onMouseOut={(e) => (e.target.style.backgroundColor = "#2563eb")}
        >
          Manage Listings
        </Link>
        <ProfileMenu />
      </div>
    </nav>
  );
}