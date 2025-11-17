package com.example.campusconnect12;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.Toast;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

import com.google.firebase.storage.FirebaseStorage;
import com.google.firebase.storage.StorageReference;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public class CreateListingActivity extends AppCompatActivity {

    private List<Uri> selectedImageUris = new ArrayList<>();
    private LinearLayout imagePreviewContainer;
    private ActivityResultLauncher<String> imagePickerLauncher;
    private boolean isUploading = false;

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
        Button addImageButton = findViewById(R.id.button_add_images);
        Button postButton = findViewById(R.id.button_post);
        imagePreviewContainer = findViewById(R.id.image_preview_container);

        // Setup image picker
        imagePickerLauncher = registerForActivityResult(
                new ActivityResultContracts.GetContent(),
                uri -> {
                    if (uri != null && selectedImageUris.size() < 6) {
                        selectedImageUris.add(uri);
                        addImagePreview(uri);
                    } else if (selectedImageUris.size() >= 6) {
                        Toast.makeText(this, "Maximum 6 images allowed", Toast.LENGTH_SHORT).show();
                    }
                }
        );

        addImageButton.setOnClickListener(v -> {
            if (selectedImageUris.size() < 6) {
                imagePickerLauncher.launch("image/*");
            } else {
                Toast.makeText(this, "Maximum 6 images allowed", Toast.LENGTH_SHORT).show();
            }
        });

        postButton.setOnClickListener(v -> {
            if (isUploading) {
                Toast.makeText(this, "Please wait, uploading images...", Toast.LENGTH_SHORT).show();
                return;
            }

            String title = titleInput.getText().toString().trim();
            String price = priceInput.getText().toString().trim();
            String desc = descInput.getText().toString().trim();

            if (title.isEmpty() || desc.isEmpty()) {
                Toast.makeText(this, "Title and description are required", Toast.LENGTH_SHORT).show();
                return;
            }

            if (price.isEmpty()) {
                price = "0";
            }

            // Upload images first, then create listing
            if (selectedImageUris.isEmpty()) {
                createListing(title, desc, price, "Main Campus", null);
            } else {
                uploadImagesAndCreateListing(title, desc, price, "Main Campus");
            }
        });
    }

    private void addImagePreview(Uri uri) {
        ImageView imageView = new ImageView(this);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(200, 200);
        params.setMargins(8, 8, 8, 8);
        imageView.setLayoutParams(params);
        imageView.setScaleType(ImageView.ScaleType.CENTER_CROP);
        imageView.setImageURI(uri);

        imageView.setOnClickListener(v -> {
            selectedImageUris.remove(uri);
            imagePreviewContainer.removeView(imageView);
            Toast.makeText(this, "Image removed", Toast.LENGTH_SHORT).show();
        });

        imagePreviewContainer.addView(imageView);
    }

    private void uploadImagesAndCreateListing(String title, String description, String price, String location) {
        isUploading = true;
        Toast.makeText(this, "Uploading images...", Toast.LENGTH_SHORT).show();

        FirebaseStorage storage = FirebaseStorage.getInstance();
        List<String> imageUrls = new ArrayList<>();
        final int[] uploadedCount = {0};

        for (Uri imageUri : selectedImageUris) {
            String fileName = "listings/" + System.currentTimeMillis() + "_" + uploadedCount[0] + ".jpg";
            StorageReference storageRef = storage.getReference().child(fileName);

            storageRef.putFile(imageUri)
                    .addOnSuccessListener(taskSnapshot -> {
                        android.util.Log.d("FIREBASE", "✅ IMAGE UPLOADED!");
                        storageRef.getDownloadUrl().addOnSuccessListener(downloadUri -> {
                            android.util.Log.d("FIREBASE", "✅ GOT URL: " + downloadUri.toString());
                            imageUrls.add(downloadUri.toString());
                            uploadedCount[0]++;

                            if (uploadedCount[0] == selectedImageUris.size()) {
                                // All images uploaded
                                isUploading = false;
                                createListing(title, description, price, location, imageUrls.get(0));
                            }
                        });
                    })
                    .addOnFailureListener(e -> {
                        android.util.Log.e("FIREBASE", "❌ UPLOAD FAILED: " + e.getMessage());
                        isUploading = false;
                        Toast.makeText(this, "Failed to upload image: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    });
        }
    }

    private void createListing(String title, String description, String price, String location, String imageUrl) {
        boolean useHotspot = false;
        String baseUrl = useHotspot
                ? "http://192.168.137.1:8080/api/"
                : "http://192.168.1.99:8080/api/";

        Retrofit retrofit = new Retrofit.Builder()
                .baseUrl(baseUrl)
                .addConverterFactory(GsonConverterFactory.create())
                .build();

        ApiService api = retrofit.create(ApiService.class);
        CreateListingRequest request = new CreateListingRequest(title, description, price, location);

        // Add image URL if available
        if (imageUrl != null && !imageUrl.isEmpty()) {
            request.images = new String[]{imageUrl};
        }

        // TODO get real data
        android.util.Log.d("CREATE", "Sending request:");
        android.util.Log.d("CREATE", "   Title :" + request.title);
        android.util.Log.d("CREATE", "   Images array :" + java.util.Arrays.toString(request.images));

        api.createListing(request).enqueue(new Callback<CreateListingResponse>() {
            @Override
            public void onResponse(Call<CreateListingResponse> call, Response<CreateListingResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().success) {
                    Toast.makeText(CreateListingActivity.this,
                            "Listing created successfully!",
                            Toast.LENGTH_LONG).show();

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