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

public class EditListingActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_create_listing);

        if (getSupportActionBar() != null) {
            getSupportActionBar().setDisplayHomeAsUpEnabled(true);
            getSupportActionBar().setTitle("Edit Listing");
        }

        ListingItem item = (ListingItem) getIntent().getSerializableExtra("listing_item");

        EditText titleInput = findViewById(R.id.input_title);
        EditText priceInput = findViewById(R.id.input_price);
        EditText descInput = findViewById(R.id.input_description);
        Button postButton = findViewById(R.id.button_post);

        if (item != null) {
            titleInput.setText(item.getTitle());
            priceInput.setText(item.getPrice().replace("$", ""));
            descInput.setText(item.getDescription());
        }

        postButton.setText("Save Changes");
        postButton.setOnClickListener(v -> {
            String title = titleInput.getText().toString().trim();
            String price = priceInput.getText().toString().trim();
            String desc = descInput.getText().toString().trim();

            if (title.isEmpty() || price.isEmpty() || desc.isEmpty()) {
                Toast.makeText(this, "Please fill all fields", Toast.LENGTH_SHORT).show();
                return;
            }

            updateListing(item.getId(), title, desc, price, item.getCampusLocation());
        });
    }

    private void updateListing(int id, String title, String description, String price, String location) {
        boolean useHotspot = false;
        String baseUrl = useHotspot
                ? "http://192.168.137.1:8080/api/"
                : "http://192.168.1.99:8080/api/";

        Retrofit retrofit = new Retrofit.Builder()
                .baseUrl(baseUrl)
                .addConverterFactory(GsonConverterFactory.create())
                .build();

        ApiService api = retrofit.create(ApiService.class);
        UpdateListingRequest request = new UpdateListingRequest(id, title, description, price, location != null ? location : "Main Campus");

        api.updateListing(request).enqueue(new Callback<BasicResponse>() {
            @Override
            public void onResponse(Call<BasicResponse> call, Response<BasicResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().success) {
                    Toast.makeText(EditListingActivity.this, "Listing updated!", Toast.LENGTH_SHORT).show();
                    setResult(RESULT_OK);
                    finish();
                } else {
                    Toast.makeText(EditListingActivity.this, "Failed to update", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<BasicResponse> call, Throwable t) {
                Toast.makeText(EditListingActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_LONG).show();
            }
        });
    }

    @Override
    public boolean onSupportNavigateUp() {
        finish();
        return true;
    }
}