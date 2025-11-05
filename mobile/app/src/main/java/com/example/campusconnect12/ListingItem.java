package com.example.campusconnect12;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

public class ListingItem implements Serializable {
    private String title;
    private String price;
    private String description;
    private int imageResId;
    private String username;
    private String displayName;
    private String profilePicUrl;
    private String imageUrls;
    private boolean isFavorite;

    public ListingItem(String title, String price, String description, int imageResId,
                       String username, String displayName, String profilePicUrl, String imageUrls) {
        this.title = title;
        this.price = price;
        this.description = description;
        this.imageResId = imageResId;
        this.username = username;
        this.displayName = displayName;
        this.profilePicUrl = profilePicUrl;
        this.imageUrls = imageUrls;
        this.isFavorite = false;
    }

    public String getTitle() { return title; }
    public String getPrice() { return price; }
    public String getDescription() { return description; }
    public int getImageResId() { return imageResId; }
    public String getUsername() { return username; }
    public String getDisplayName() { return displayName; }
    public String getProfilePicUrl() { return profilePicUrl; }
    public String getImageUrls() { return imageUrls; }
    public boolean isFavorite() { return isFavorite; }
    public void setFavorite(boolean favorite) { isFavorite = favorite; }
}