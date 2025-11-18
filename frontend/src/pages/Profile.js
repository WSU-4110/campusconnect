import React, { useEffect, useState } from "react";
import { updateProfile } from "firebase/auth";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../firebase"; 

export default function Profile() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);
  const [bookmarkedListings, setBookmarkedListings] = useState([]);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    loadProfile();
  }, [user, navigate]);

  // Fetch bookmarked listings when user changes
  useEffect(() => {
    if (!user?.uid) return;

    fetch(`http://localhost:8080/api/get_bookmarks.php?user_id=${user.uid}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setBookmarkedListings(data);
        }
      })
      .catch(err => console.error("Error loading bookmarks:", err));
  }, [user]);

  const loadProfile = async () => {
    if (!user?.uid) return;
    
    try {
      setLoading(true);
      setStatusMsg("");
      
      // First, ensure user is registered in database
      try {
        await fetch("http://localhost:8080/api/register_firebase_user.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid: user.uid,
            email: user.email || "",
            name: user.displayName || user.email?.split("@")[0] || "User"
          })
        });
      } catch (regError) {
        console.warn("User registration warning:", regError);
      }
      
      // Now load profile with email and name as fallback
      const profileUrl = `http://localhost:8080/api/user_profile.php?user_id=${user.uid}&email=${encodeURIComponent(user.email || "")}&name=${encodeURIComponent(user.displayName || user.email?.split("@")[0] || "User")}`;
      const response = await fetch(profileUrl);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Profile API HTTP error:", response.status, errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        setProfileData(data.data);
        setName(data.data.user.name);
      } else {
        const errorMsg = data.error || "Failed to load profile";
        setStatusMsg("❌ Error: " + errorMsg);
        console.error("Profile API error response:", JSON.stringify(data, null, 2));
      }
    } catch (error) {
      console.error("Error loading profile:", error);
      setStatusMsg("❌ Error loading profile: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !name.trim()) return;
    setSaving(true);
    setStatusMsg("");

    try {
      // Update Firebase profile
      await updateProfile(user, { displayName: name.trim() });
      
      // Update backend database
      const response = await fetch("http://localhost:8080/api/user_profile.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.uid,
          name: name.trim()
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      if (data.success) {
        setStatusMsg("✅ Profile updated successfully!");
        setEditing(false);
        loadProfile(); // Reload to get updated data
      } else {
        setStatusMsg("❌ Error updating profile: " + (data.error || "Unknown error"));
      }
    } catch (error) {
      setStatusMsg("❌ Error updating profile: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
  const file = e.target.files[0];
  if (!file || !user) return;

  setPhotoUploading(true);

  try {
    const storageRef = ref(storage, `profilePictures/${user.uid}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);

    await updateProfile(user, { photoURL: downloadURL });

    // Update backend DB
    await fetch("http://localhost:8080/api/user_profile.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: user.uid,
        profile_image: downloadURL
      })
    });

    setProfileData({
      ...profileData,
      user: {
        ...profileData.user,
        profile_image: downloadURL
      }
    });

    setStatusMsg("✅ Profile photo updated!");
  } catch (error) {
    console.error(error);
    setStatusMsg("❌ Error uploading photo");
  }

  setPhotoUploading(false);
};

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  if (loading) {
    return (
      <div style={container}>
        <div style={loadingStyle}>Loading profile...</div>
      </div>
    );
  }

  if (!profileData && !loading) {
    return (
      <div style={container}>
        <h1 style={title}>My Profile</h1>
        <div style={errorStyle}>
          <p>Error loading profile data</p>
          {statusMsg && <p style={{ marginTop: "12px", color: "#dc2626" }}>{statusMsg}</p>}
          <button onClick={loadProfile} style={retryButton}>Retry</button>
        </div>
      </div>
    );
  }

  const { user: userInfo, stats, recent_listings } = profileData || {};
  const initials = userInfo?.name ? userInfo.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'U';
  
  // Ensure stats exist with defaults
  const safeStats = {
    total_listings: stats?.total_listings || 0,
    active_listings: stats?.active_listings || 0,
    archived_listings: stats?.archived_listings || 0,
    messages_sent: stats?.messages_sent || 0,
    messages_received: stats?.messages_received || 0
  };
  
  const safeListings = recent_listings || [];

  return (
    <div style={container}>
      <h1 style={title}>My Profile</h1>
      
      {/* Profile Header Card */}
      <div style={headerCard}>
        <div style={avatarSection}>
  {/* Avatar */}
  <div style={{ ...avatarStyle, padding: 0, overflow: "hidden" }}>
    {user.photoURL || userInfo?.profile_image ? (
      <img
        src={user.photoURL || userInfo.profile_image}
        alt="Profile"
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          borderRadius: "50%"
        }}
      />
    ) : (
      initials
    )}
  </div>

  {/* Upload Button (only when editing) */}
  {editing && (
    <label 
      style={{
        cursor: "pointer",
        marginTop: "8px",
        fontSize: "14px",
        color: "#2563eb",
        fontWeight: "600",
        display: "block"
      }}
    >
      {photoUploading ? "Uploading..." : "Change Photo"}
      <input 
        type="file" 
        accept="image/*" 
        style={{ display: "none" }} 
        onChange={handlePhotoUpload} 
      />
    </label>
  )}
          <div style={userInfoSection}>
            {editing ? (
              <div style={editSection}>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={editInput}
                  placeholder="Your name"
                />
                <div style={editButtons}>
                  <button onClick={handleSave} disabled={saving} style={saveButton}>
                    {saving ? "Saving..." : "Save"}
                  </button>
                  <button onClick={() => { setEditing(false); setName(userInfo?.name || ""); }} style={cancelButton}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div style={nameRow}>
                  <h2 style={userName}>{userInfo?.name || "User"}</h2>
                  {Number(userInfo?.moderator) === 1 && (
                    <span style={moderatorBadge}>Moderator</span>
                  )}
                </div>
                <button onClick={() => setEditing(true)} style={editButton}>
                  ✏️ Edit Profile
                </button>
              </>
            )}
            <p style={userEmail}>{userInfo?.email || "No email"}</p>
            <p style={joinDate}>Member since {formatDate(userInfo?.created_at)}</p>
            {statusMsg && <p style={statusText}>{statusMsg}</p>}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={statsGrid}>
        <div style={statCard}>
          <div style={statIcon}>📦</div>
          <div style={statContent}>
            <div style={statNumber}>{safeStats.total_listings}</div>
            <div style={statLabel}>Total Listings</div>
          </div>
        </div>
        <div style={statCard}>
          <div style={statIcon}>✅</div>
          <div style={statContent}>
            <div style={statNumber}>{safeStats.active_listings}</div>
            <div style={statLabel}>Active Listings</div>
          </div>
        </div>
        <div style={statCard}>
          <div style={statIcon}>💬</div>
          <div style={statContent}>
            <div style={statNumber}>{safeStats.messages_sent + safeStats.messages_received}</div>
            <div style={statLabel}>Total Messages</div>
          </div>
        </div>
        <div style={statCard}>
          <div style={statIcon}>📨</div>
          <div style={statContent}>
            <div style={statNumber}>{safeStats.messages_received}</div>
            <div style={statLabel}>Messages Received</div>
          </div>
        </div>
      </div>

      {/* Recent Listings */}
      <div style={sectionCard}>
        <div style={sectionHeader}>
          <h2 style={sectionTitle}>Recent Listings</h2>
          <Link to="/my-listings" style={viewAllLink}>
            View All →
          </Link>
        </div>
        {safeListings.length === 0 ? (
          <div style={emptyState}>
            <p>No listings yet.</p>
            <Link to="/create" style={createLink}>
              Create Your First Listing
            </Link>
          </div>
        ) : (
          <div style={listingsGrid}>
            {safeListings.map((listing) => (
              <Link
                key={listing.id}
                to={`/listing/${listing.id}`}
                style={listingCard}
              >
                {listing.image_url ? (
                  <img src={listing.image_url} alt={listing.title} style={listingImage} />
                ) : (
                  <div style={listingImagePlaceholder}>No Image</div>
                )}
                <div style={listingContent}>
                  <h3 style={listingTitle}>{listing.title}</h3>
                  <p style={listingPrice}>
                    {parseFloat(listing.price) === 0 ? "Free" : `$${listing.price}`}
                  </p>
                  <div style={listingMeta}>
                    <span style={listingStatus}>{listing.status}</span>
                    <span style={listingDate}>{formatDate(listing.created_at)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Bookmarked Listings */}
      <div style={sectionCard}>
        <div style={sectionHeader}>
          <h2 style={sectionTitle}>Bookmarked Listings</h2>
          <Link to="/bookmarks" style={viewAllLink}>
            View All →
          </Link>
        </div>

        {bookmarkedListings.length === 0 ? (
          <div style={emptyState}>
            <p>You haven't bookmarked any listings yet.</p>
          </div>
        ) : (
          <div style={listingsGrid}>
            {bookmarkedListings.map((listing) => (
              <Link
                key={listing.id}
                to={`/listing/${listing.id}`}
                style={listingCard}
              >
                {listing.image_url ? (
                  <img src={listing.image_url} alt={listing.title} style={listingImage} />
                ) : (
                  <div style={listingImagePlaceholder}>No Image</div>
                )}
                <div style={listingContent}>
                  <h3 style={listingTitle}>{listing.title}</h3>
                  <p style={listingPrice}>
                    {parseFloat(listing.price) === 0 ? "Free" : `$${listing.price}`}
                  </p>
                  <div style={listingMeta}>
                    <span style={listingStatus}>{listing.status}</span>
                    <span style={listingDate}>{formatDate(listing.created_at)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const container = {
  padding: "40px",
  maxWidth: "1200px",
  margin: "0 auto",
};

const title = {
  fontSize: "32px",
  fontWeight: "700",
  marginBottom: "30px",
  color: "#111827",
};

const loadingStyle = {
  textAlign: "center",
  padding: "60px",
  fontSize: "18px",
  color: "#6b7280",
};

const errorStyle = {
  textAlign: "center",
  padding: "60px",
  fontSize: "18px",
  color: "#dc2626",
};

const headerCard = {
  backgroundColor: "white",
  borderRadius: "16px",
  padding: "40px",
  boxShadow: "0 2px 12px rgba(0,0,0,0.1)",
  marginBottom: "30px",
};

const avatarSection = {
  display: "flex",
  alignItems: "center",
  gap: "24px",
};

const avatarStyle = {
  width: "100px",
  height: "100px",
  borderRadius: "50%",
  backgroundColor: "#2563eb",
  color: "white",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "36px",
  fontWeight: "700",
  flexShrink: 0,
};

const userInfoSection = {
  flex: 1,
};

const nameRow = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  flexWrap: "wrap",
};

const userName = {
  fontSize: "28px",
  fontWeight: "700",
  margin: "0 0 8px 0",
  color: "#111827",
};

const moderatorBadge = {
  backgroundColor: "#fef3c7",
  color: "#b45309",
  borderRadius: "999px",
  padding: "4px 12px",
  fontSize: "12px",
  fontWeight: "700",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
};

const userEmail = {
  fontSize: "16px",
  color: "#6b7280",
  margin: "0 0 4px 0",
};

const joinDate = {
  fontSize: "14px",
  color: "#9ca3af",
  margin: "0",
};

const editButton = {
  backgroundColor: "#f3f4f6",
  color: "#111827",
  border: "none",
  padding: "8px 16px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "600",
  fontSize: "14px",
  marginTop: "12px",
  transition: "background-color 0.2s ease",
};

const editSection = {
  display: "flex",
  flexDirection: "column",
  gap: "12px",
};

const editInput = {
  padding: "12px",
  fontSize: "16px",
  borderRadius: "8px",
  border: "2px solid #e5e7eb",
  width: "100%",
  maxWidth: "400px",
};

const editButtons = {
  display: "flex",
  gap: "12px",
};

const saveButton = {
  backgroundColor: "#2563eb",
  color: "white",
  border: "none",
  padding: "10px 20px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "600",
  fontSize: "14px",
};

const cancelButton = {
  backgroundColor: "#f3f4f6",
  color: "#111827",
  border: "none",
  padding: "10px 20px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "600",
  fontSize: "14px",
};

const statusText = {
  marginTop: "12px",
  fontSize: "14px",
  color: "#2563eb",
  fontWeight: "500",
};

const statsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
  gap: "20px",
  marginBottom: "30px",
};

const statCard = {
  backgroundColor: "white",
  borderRadius: "12px",
  padding: "24px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  display: "flex",
  alignItems: "center",
  gap: "16px",
};

const statIcon = {
  fontSize: "32px",
};

const statContent = {
  flex: 1,
};

const statNumber = {
  fontSize: "28px",
  fontWeight: "700",
  color: "#111827",
  marginBottom: "4px",
};

const statLabel = {
  fontSize: "14px",
  color: "#6b7280",
};

const sectionCard = {
  backgroundColor: "white",
  borderRadius: "16px",
  padding: "30px",
  boxShadow: "0 2px 12px rgba(0,0,0,0.1)",
};

const sectionHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "24px",
};

const sectionTitle = {
  fontSize: "24px",
  fontWeight: "700",
  color: "#111827",
  margin: 0,
};

const viewAllLink = {
  color: "#2563eb",
  textDecoration: "none",
  fontWeight: "600",
  fontSize: "14px",
  transition: "color 0.2s ease",
};

const emptyState = {
  textAlign: "center",
  padding: "60px 20px",
  color: "#6b7280",
};

const createLink = {
  display: "inline-block",
  marginTop: "16px",
  backgroundColor: "#2563eb",
  color: "white",
  padding: "12px 24px",
  borderRadius: "8px",
  textDecoration: "none",
  fontWeight: "600",
  fontSize: "14px",
};

const listingsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
  gap: "20px",
};

const listingCard = {
  backgroundColor: "#f9fafb",
  borderRadius: "12px",
  overflow: "hidden",
  textDecoration: "none",
  color: "inherit",
  transition: "transform 0.2s ease, box-shadow 0.2s ease",
  display: "flex",
  flexDirection: "column",
};

const listingImage = {
  width: "100%",
  height: "180px",
  objectFit: "cover",
};

const listingImagePlaceholder = {
  width: "100%",
  height: "180px",
  backgroundColor: "#e5e7eb",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "#9ca3af",
  fontSize: "14px",
};

const listingContent = {
  padding: "16px",
};

const listingTitle = {
  fontSize: "18px",
  fontWeight: "600",
  margin: "0 0 8px 0",
  color: "#111827",
};

const listingPrice = {
  fontSize: "20px",
  fontWeight: "700",
  color: "#16a34a",
  margin: "0 0 8px 0",
};

const listingMeta = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  fontSize: "12px",
  color: "#6b7280",
};

const listingStatus = {
  backgroundColor: "#dbeafe",
  color: "#1e40af",
  padding: "4px 8px",
  borderRadius: "4px",
  fontWeight: "600",
  textTransform: "capitalize",
};

const listingDate = {
  fontSize: "12px",
};

const retryButton = {
  marginTop: "16px",
  backgroundColor: "#2563eb",
  color: "white",
  border: "none",
  padding: "10px 20px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "600",
  fontSize: "14px",
};
