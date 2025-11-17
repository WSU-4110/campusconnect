import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";

export default function LogoutButton() {
  const navigate = useNavigate();
  const location = useLocation();

  // Hide logout on login/signup pages
  if (location.pathname === "/login" || location.pathname === "/signup") {
    return null;
  }

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Error logging out. Please try again.");
    }
  };

  return (
    <button
      onClick={handleLogout}
      style={{
        backgroundColor: "#ef4444",
        color: "white",
        border: "none",
        borderRadius: "6px",
        padding: "10px 18px",
        cursor: "pointer",
        fontWeight: "600",
        fontSize: "14px",
        transition: "background 0.2s ease",
      }}
      onMouseOver={(e) => (e.target.style.backgroundColor = "#dc2626")}
      onMouseOut={(e) => (e.target.style.backgroundColor = "#ef4444")}
    >
      Log Out
    </button>
  );
}