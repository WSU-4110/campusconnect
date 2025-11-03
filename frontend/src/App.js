import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Listings from "./pages/Listings";
import CreateListing from "./pages/CreateListing";
import ManageListings from "./pages/ManageListings";
import EditListing from "./pages/EditListing";
import ListingDetail from "./pages/ListingDetail";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import LogoutButton from "./components/LogoutButton";

export default function App() {
  return (
    <div style={{ backgroundColor: "#f5f5f5", padding: "20px" }}>
      <Router>
        <LogoutButton />
        <Routes>
          <Route path="/" element={<Listings />} />
          <Route path="/create" element={<CreateListing />} />
          <Route path="/manage" element={<ManageListings />} />
          <Route path="/edit/:id" element={<EditListing />} />
          <Route path="/listing/:id" element={<ListingDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Routes>
      </Router>
    </div>
  );
}
