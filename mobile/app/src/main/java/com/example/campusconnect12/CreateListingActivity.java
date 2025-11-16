package com.example.campusconnect12;

import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public class CreateListingActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_create_listing);

        if (getSupportActionBar() != null) {
            getSupportActionBar().setDisplayHomeAsUpEnabled(true);
            getSupportActionBar().setTitle("Create Listing");
        }

        EditText titleInput = findViewById(R.id.input_title);
        EditText priceInput = findViewById(R.id.input_price);
        EditText descInput = findViewById(R.id.input_description);
        Button postButton = findViewById(R.id.button_post);

        postButton.setOnClickListener(v -> {
            String title = titleInput.getText().toString().trim();
            String price = priceInput.getText().toString().trim();
            String desc = descInput.getText().toString().trim();

            if (title.isEmpty() || price.isEmpty() || desc.isEmpty()) {
                Toast.makeText(this, "Please fill all fields", Toast.LENGTH_SHORT).show();
                return;
            }

            // Create listing via API
            createListing(title, desc, price, "Main Campus");
        });
    }

    private void createListing(String title, String description, String price, String location) {
        boolean useHotspot = false; // IP ADDRESS FLAG
        String baseUrl = useHotspot
                ? "http://192.168.137.1:8080/api/"
                : "http://192.168.1.99:8080/api/";

        Retrofit retrofit = new Retrofit.Builder()
                .baseUrl(baseUrl)
                .addConverterFactory(GsonConverterFactory.create())
                .build();

        ApiService api = retrofit.create(ApiService.class);
        CreateListingRequest request = new CreateListingRequest(title, description, price, location);

        api.createListing(request).enqueue(new Callback<CreateListingResponse>() {
            @Override
            public void onResponse(Call<CreateListingResponse> call, Response<CreateListingResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().success) {
                    Toast.makeText(CreateListingActivity.this,
                            "Listing created! ID: " + response.body().listing_id,
                            Toast.LENGTH_LONG).show();

                    // Tell HomeFragment to refresh
                    setResult(RESULT_OK);
                    finish();
                } else {
                    Toast.makeText(CreateListingActivity.this,
                            "Failed to create listing",
                            Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<CreateListingResponse> call, Throwable t) {
                Toast.makeText(CreateListingActivity.this,
                        "Connection error: " + t.getMessage(),
                        Toast.LENGTH_LONG).show();
            }
        });
    }

    @Override
    public boolean onSupportNavigateUp() {
        finish();
        return true;
    }
}