import React, { useEffect, useState } from "react";
import { auth } from "../firebase";
import { updateProfile } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const navigate = useNavigate();
  const user = auth.currentUser;
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [user, navigate]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setStatusMsg("");

    try {
      await updateProfile(user, { displayName });
      setStatusMsg("✅ Profile updated successfully!");
    } catch (error) {
      setStatusMsg("❌ Error updating profile: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={container}>
      <h1 style={title}>My Profile</h1>
      <div style={card}>
        <div style={field}>
          <label style={label}>Display Name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            style={input}
          />
        </div>

        <div style={field}>
          <label style={label}>Email</label>
          <input type="email" value={email} readOnly style={inputDisabled} />
        </div>

        <div style={{ marginTop: "16px" }}>
          <button onClick={handleSave} disabled={saving} style={button}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {statusMsg && <p style={statusText}>{statusMsg}</p>}
      </div>
    </div>
  );
}

const container = {
  padding: "40px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const title = {
  fontSize: "28px",
  fontWeight: "700",
  marginBottom: "20px",
};

const card = {
  backgroundColor: "white",
  borderRadius: "10px",
  padding: "30px",
  boxShadow: "0 2px 12px rgba(0,0,0,0.1)",
  width: "100%",
  maxWidth: "450px",
};

const field = {
  display: "flex",
  flexDirection: "column",
  marginBottom: "16px",
};

const label = {
  fontWeight: "600",
  marginBottom: "8px",
};

const input = {
  padding: "10px",
  fontSize: "15px",
  borderRadius: "6px",
  border: "1px solid #ccc",
};

const inputDisabled = {
  ...input,
  backgroundColor: "#f9fafb",
  color: "#6b7280",
};

const button = {
  backgroundColor: "#2563eb",
  color: "white",
  border: "none",
  padding: "10px 16px",
  borderRadius: "6px",
  cursor: "pointer",
  fontWeight: "600",
};

const statusText = {
  marginTop: "12px",
  fontSize: "14px",
  color: "#2563eb",
};