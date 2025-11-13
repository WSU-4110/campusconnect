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
    public int[] getImageResIdArray() {
        List<Integer> imageList = new ArrayList<>();

        if (imageUrls != null && !imageUrls.isEmpty()) {
            String[] urls = imageUrls.split(",");
            for (String url : urls) {
                url = url.trim();
                int resId = getImageResourceFromUrl(url);
                if (resId != 0) {
                    imageList.add(resId);
                }
            }
        }

        // If no images found, use the single imageResId as fallback
        if (imageList.isEmpty() && imageResId != 0) {
            imageList.add(imageResId);
        }

        // Convert List to int array
        int[] result = new int[imageList.size()];
        for (int i = 0; i < imageList.size(); i++) {
            result[i] = imageList.get(i);
        }
        return result;
    }

    private int getImageResourceFromUrl(String imageName) {
        switch (imageName) {
            case "demo_image_0.png": return R.drawable.demo_image_0;
            case "demo_image_1.png": return R.drawable.demo_image_1;
            case "demo_image_2.png": return R.drawable.demo_image_2;
            case "demo_image_3.png": return R.drawable.demo_image_3;
            case "demo_image_4.png": return R.drawable.demo_image_4;
            case "demo_image_5.png": return R.drawable.demo_image_5;
            default: return 0;
        }
    }
}