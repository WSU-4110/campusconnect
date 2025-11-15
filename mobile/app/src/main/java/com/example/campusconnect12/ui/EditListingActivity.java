package com.example.campusconnect12;

import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

public class EditListingActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_create_listing); // Reuse same layout

        if (getSupportActionBar() != null) {
            getSupportActionBar().setDisplayHomeAsUpEnabled(true);
            getSupportActionBar().setTitle("Edit Listing");
        }

        // Get listing data from intent
        ListingItem item = (ListingItem) getIntent().getSerializableExtra("listing_item");

        EditText titleInput = findViewById(R.id.input_title);
        EditText priceInput = findViewById(R.id.input_price);
        EditText descInput = findViewById(R.id.input_description);
        Button postButton = findViewById(R.id.button_post);

        // Pre-fill with existing data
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

            // TODO: Send updates to backend
            Toast.makeText(this, "Listing updated! (Backend not connected)", Toast.LENGTH_SHORT).show();
            finish();
        });
    }

    @Override
    public boolean onSupportNavigateUp() {
        finish();
        return true;
    }
}