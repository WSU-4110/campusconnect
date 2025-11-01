import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Listings from "./pages/Listings";
import CreateListing from "./pages/CreateListing";
import ManageListings from "./pages/ManageListings";
import EditListing from "./pages/EditListing";
import ListingDetail from "./pages/ListingDetail";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Listings />} />
        <Route path="/create" element={<CreateListing />} />
        <Route path="/manage" element={<ManageListings />} />
        <Route path="/edit/:id" element={<EditListing />} />
        <Route path="/listing/:id" element={<ListingDetail />} />
      </Routes>
    </Router>
  );
}