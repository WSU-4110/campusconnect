package com.example.campusconnect12;

import java.util.List;
import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.POST;
import retrofit2.http.Query;

public interface ApiService {
    @GET("listings.php")
    Call<ListingsResponse> getListings();

    @GET("listings.php")
    Call<ListingsResponse> getUserListings(@Query("user_id") String userId);

    @POST("create_listing.php")
    Call<CreateListingResponse> createListing(@Body CreateListingRequest request);

    @POST("update_listing.php")
    Call<BasicResponse> updateListing(@Body UpdateListingRequest request);

    @POST("delete_listing.php")
    Call<BasicResponse> deleteListing(@Body DeleteListingRequest request);

    @GET("user_profile.php")
    Call<UserProfileResponse> getUserProfile(@Query("user_id") String userId);
}

// Request/Response classes
class CreateListingRequest {
    public String user_id = "1"; // TODO: Get from Firebase auth
    public String title;
    public String description;
    public String price;
    public String campus_location;
    public String[] images = new String[]{"placeholder.jpg"};

    public CreateListingRequest(String title, String description, String price, String location) {
        this.title = title;
        this.description = description;
        this.price = price;
        this.campus_location = location;
    }
}

class UpdateListingRequest {
    public int id;
    public String title;
    public String description;
    public String price;
    public String campus_location;

    public UpdateListingRequest(int id, String title, String description, String price, String location) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.price = price;
        this.campus_location = location;
    }
}

class CreateListingResponse {
    public boolean success;
    public String message;
    public int listing_id;
}

class UserProfileResponse {
    public boolean success;
    public ProfileData data;
}

class ProfileData {
    public UserInfo user;
    public ProfileStats stats;
    public List<ListingItem> recent_listings;
}

class UserInfo {
    public String id;
    public String email;
    public String name;
    public boolean verified;
}

class ProfileStats {
    public int total_listings;
    public int active_listings;
    public int archived_listings;
}
