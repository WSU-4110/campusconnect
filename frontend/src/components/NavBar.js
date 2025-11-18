import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import ProfileMenu from "./ProfileMenu";
import logo from "../assets/cclogo.jpg";
import { getAuth, onAuthStateChanged } from "firebase/auth";

export default function Navbar() {
  const location = useLocation();
  const isAuthPage = ["/login", "/signup"].includes(location.pathname);
  const [user, setUser] = useState(null);
  const auth = getAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, [auth]);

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
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          cursor: "pointer",
        }}
      >
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "center",
            textDecoration: "none",
            color: "#111827",
          }}
        >
          <img
            src={logo}
            alt="CampusConnect Logo"
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "8px",
              objectFit: "cover",
            }}
          />
          <span
            style={{
              marginLeft: "10px",
              fontWeight: "700",
              fontSize: "22px",
              fontFamily: "Inter, system-ui, sans-serif",
            }}
          >
            CampusConnect
          </span>
        </Link>
      </div>

      {/* Right side - Actions */}
      <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
        <Link
          to="/map-view"          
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
          

          🗺️ Map View
        </Link>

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

        <ProfileMenu
          user={user}
          trigger={
            user?.photoURL ? (
              <img
                src={user.photoURL}
                alt="Profile"
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "2px solid #e5e7eb",
                  cursor: "pointer",
                }}
              />
            ) : null
          }
        />
      </div>
    </nav>
  );
}
