package com.example.campusconnect12;

import retrofit2.Call;
import retrofit2.http.GET;

public interface ApiService {
    @GET("listings.php")
    Call<ListingsResponse> getListings();
}
