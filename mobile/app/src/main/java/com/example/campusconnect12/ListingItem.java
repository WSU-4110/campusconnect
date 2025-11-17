package com.example.campusconnect12;

import com.google.gson.annotations.SerializedName;
import java.io.Serializable;

public class ListingItem implements Serializable {
    @SerializedName("id")
    private int id;

    @SerializedName("user_id")
    private int userId;

    @SerializedName("title")
    private String title;

    @SerializedName("description")
    private String description;

    @SerializedName("price")
    private String price;

    @SerializedName("campus_location")
    private String campusLocation;

    @SerializedName("created_at")
    private String createdAt;

    @SerializedName("image_url")
    private String imageUrl;

    // For compatibility with existing code
    private int imageResId = R.drawable.demo_image_0; // Default image
    private String username = "";
    private String displayName = "";
    private String profilePicUrl = "";
    private String imageUrls = "";
    private boolean isFavorite = false;

    // Keep existing constructor for backward compatibility
    public ListingItem(String title, String price, String description, int imageResId,
                       String username, String displayName, String profilePicUrl, String imageUrls) {
        this.title = title;
        this.price = "$" + price;
        this.description = description;
        this.imageResId = imageResId;
        this.username = username;
        this.displayName = displayName;
        this.profilePicUrl = profilePicUrl;
        this.imageUrls = imageUrls;
    }

    // Getters
    public int getId() { return id; }
    public String getTitle() { return title; }
    public String getPrice() { return price.startsWith("$") ? price : "$" + price; }
    public String getDescription() { return description; }
    public int getImageResId() { return imageResId; }
    public String getUsername() { return username; }
    public String getDisplayName() { return displayName != null && !displayName.isEmpty() ? displayName : "User " + userId; }
    public String getProfilePicUrl() { return profilePicUrl; }
    public String getImageUrls() {
        // Return backend image_url if available
        if (imageUrl != null && !imageUrl.isEmpty()) {
            return imageUrl;
        }
        return imageUrls != null ? imageUrls : "";
    }
    public boolean isFavorite() { return isFavorite; }
    public String getCampusLocation() { return campusLocation; }

    public void setFavorite(boolean favorite) { isFavorite = favorite; }

    public int[] getImageResIdArray() {
        // For now, return default image
        return new int[]{imageResId};
    }

    public int getUserId() {
        return userId;
    }
}