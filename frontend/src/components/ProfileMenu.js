import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function ProfileMenu({ trigger }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(null);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Error logging out. Please try again.");
    }
  };

  // Gets initial for navbar 'avatar' in top right if no picture is provided
  const getInitial = () => {
    if (!user) return "U";
    
    // Try displayName first
    if (user.displayName && user.displayName.trim()) {
      return user.displayName.trim()[0].toUpperCase();
    }
    
    // Fall back to email
    if (user.email) {
      return user.email[0].toUpperCase();
    }
    
    return "U";
  };

  return (
    <div
      style={containerStyle}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <div style={avatarContainerStyle}>
        {/* Use custom trigger if provided, otherwise use default button */}
        {trigger ? (
          <div style={{ cursor: "pointer" }}>{trigger}</div>
        ) : (
          <button style={avatarButtonStyle}>{getInitial()} ▾</button>
        )}

        {/* Dropdown appears on hover */}
        <div
          style={{
            ...dropdownStyle,
            opacity: isOpen ? 1 : 0,
            pointerEvents: isOpen ? "auto" : "none",
            transform: isOpen ? "translateY(0)" : "translateY(-8px)",
          }}
        >
          <button
            onClick={() => navigate("/my-listings")}
            onMouseEnter={() => setHoveredItem("my-listings")}
            onMouseLeave={() => setHoveredItem(null)}
            style={{
              ...menuItem,
              backgroundColor: hoveredItem === "my-listings" ? "#f3f4f6" : "transparent",
            }}
          >
            📋 My Listings
          </button>
          <button
            onClick={() => navigate("/profile")}
            onMouseEnter={() => setHoveredItem("profile")}
            onMouseLeave={() => setHoveredItem(null)}
            style={{
              ...menuItem,
              backgroundColor: hoveredItem === "profile" ? "#f3f4f6" : "transparent",
            }}
          >
            👤 Profile
          </button>
          <button
            onClick={() => navigate("/settings")}
            onMouseEnter={() => setHoveredItem("settings")}
            onMouseLeave={() => setHoveredItem(null)}
            style={{
              ...menuItem,
              backgroundColor: hoveredItem === "settings" ? "#f3f4f6" : "transparent",
            }}
          >
            ⚙️ Settings
          </button>
          <hr style={dividerStyle} />
          <button
            onClick={handleLogout}
            onMouseEnter={() => setHoveredItem("logout")}
            onMouseLeave={() => setHoveredItem(null)}
            style={{
              ...menuItem,
              color: "#dc2626",
              fontWeight: "600",
              backgroundColor: hoveredItem === "logout" ? "#fee2e2" : "transparent",
            }}
          >
            🚪 Log Out
          </button>
        </div>
      </div>
    </div>
  );
}

const containerStyle = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const avatarContainerStyle = {
  position: "relative",
};

const avatarButtonStyle = {
  width: "42px",
  height: "42px",
  borderRadius: "50%",
  backgroundColor: "#2563eb",
  color: "white",
  border: "none",
  cursor: "pointer",
  fontWeight: "bold",
  fontSize: "16px",
  transition: "background-color 0.2s ease",
};

const dropdownStyle = {
  position: "absolute",
  top: "48px",
  right: 0,
  backgroundColor: "white",
  border: "1px solid #ddd",
  borderRadius: "8px",
  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
  width: "160px",
  padding: "6px 0",
  transition: "opacity 0.2s ease, transform 0.2s ease",
};

const menuItem = {
  width: "100%",
  background: "none",
  border: "none",
  textAlign: "left",
  padding: "10px 14px",
  fontSize: "14px",
  cursor: "pointer",
  color: "#111827",
  transition: "background 0.15s ease",
  fontFamily: "Inter, system-ui, sans-serif",
};

const dividerStyle = {
  margin: "4px 0",
  border: "none",
  borderTop: "1px solid #eee",
};