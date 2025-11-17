import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Listings from "./pages/Listings";
import CreateListing from "./pages/CreateListing";
import EditListing from "./pages/EditListing";
import ListingDetail from "./pages/ListingDetail";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Navbar from "./components/NavBar";
import Profile from "./pages/Profile";
import MyListings from "./pages/MyListings";
import Messages from "./pages/Messages";
import { AuthProvider } from "./context/AuthContext";
import Bookmarks from "./pages/Bookmarks";

export default function App() {
  return (
    <div style={{ backgroundColor: "#f9fafb", minHeight: "100vh" }}>
      <AuthProvider>
        <Router>
          <Navbar />
          <Routes>
            <Route path="/" element={<Listings />} />
            <Route path="/create" element={<CreateListing />} />
            <Route path="/edit/:id" element={<EditListing />} />
            <Route path="/listing/:id" element={<ListingDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/my-listings" element={<MyListings />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/bookmarks" element={<Bookmarks />} />
          </Routes>
        </Router>
      </AuthProvider>
    </div>
  );
}
