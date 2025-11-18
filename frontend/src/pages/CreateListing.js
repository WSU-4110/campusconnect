import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { uploadListingImage } from "../utils/uploadImage";
import "./CreateListing.css";

export default function CreateListing() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    campus_location: "",
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const validImages = files.filter((file) => file.type.startsWith("image/"));
    if (validImages.length !== files.length) {
      setError("Only image files are allowed.");
      return;
    }

    setImageFiles(validImages);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError("You must be logged in to create a listing.");
      return;
    }

    setSubmitting(true);
    let imageUrls = [];

    // Upload images if provided
    if (imageFiles.length > 0) {
      try {
        imageUrls = await Promise.all(
          imageFiles.map((file) => uploadListingImage(file, currentUser.uid))
        );
      } catch (uploadError) {
        console.error("Image upload failed:", uploadError);
        setError("Failed to upload one or more images.");
        setSubmitting(false);
        return;
      }
    }

    const priceValue = formData.price === "" || parseFloat(formData.price) === 0 ? "0.00" : parseFloat(formData.price).toFixed(2);

    const response = await fetch("http://localhost:8080/api/create_listing.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...formData,
        price: priceValue,
        user_id: currentUser.uid,
        images: imageUrls,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    setSubmitting(false);

    if (data.success) {
      alert("Listing created successfully!");
      navigate("/my-listings");
    } else {
      setError(data.error || "Failed to create listing.");
    }
  };

  return (
    <div className="create-listing-container">
      <h1 className="create-listing-title">Create a New Listing</h1>

      {error && (
        <div className="create-listing-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="create-listing-form">
        <div className="form-group">
          <label className="form-label">Title *</label>
          <input
            className="form-input"
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            maxLength={100}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Description *</label>
          <textarea
            className="form-textarea"
            name="description"
            value={formData.description}
            onChange={handleChange}
            maxLength={1000}
            required
            rows="4"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Price ($) <span style={{ color: "#6b7280", fontWeight: "normal" }}>(Enter 0 or leave blank for free)</span></label>
          <input
            className="form-input"
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            min="0"
            max="9999"
            step="1"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Campus Location *</label>
          <select
            className="form-select"
            name="campus_location"
            value={formData.campus_location}
            onChange={handleChange}
            required
          >
            <option value="">Select a location...</option>
            <option value="Main Campus">Main Campus</option>
            <option value="North Campus">North Campus</option>
            <option value="South Campus">South Campus</option>
            <option value="East Campus">East Campus</option>
            <option value="West Campus">West Campus</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Upload Images *</label>
          <input
            className="form-input"
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageSelect}
          />
          {imageFiles.length > 0 && (
            <div className="image-preview-list">
              {imageFiles.map((file, idx) => (
                <img
                  key={idx}
                  src={URL.createObjectURL(file)}
                  alt="preview"
                  className="image-preview"
                />
              ))}
            </div>
          )}
        </div>

        <div className="form-actions">
          <button
            type="submit"
            disabled={submitting}
            className={`form-submit-btn${submitting ? " disabled" : ""}`}
          >
            {submitting ? "Creating..." : "Create Listing"}
          </button>
          <Link to="/" className="form-cancel-btn">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}