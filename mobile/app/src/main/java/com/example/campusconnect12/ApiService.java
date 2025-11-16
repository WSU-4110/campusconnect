package com.example.campusconnect12;

import java.util.List;
import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.POST;

public interface ApiService {
    @GET("listings.php")
    Call<ListingsResponse> getListings();

    @POST("create_listing.php")
    Call<CreateListingResponse> createListing(@Body CreateListingRequest request);
}

class CreateListingRequest {
    public int user_id = 1; // TODO: Get from logged-in user
    public String title;
    public String description;
    public String price;
    public String campus_location;
    public String[] images = new String[]{"placeholder.jpg"}; // Required by API

    public CreateListingRequest(String title, String description, String price, String location) {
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