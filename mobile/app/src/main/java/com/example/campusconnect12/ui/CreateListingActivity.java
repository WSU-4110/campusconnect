package com.example.campusconnect12;

import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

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

            // TODO: Send to backend
            Toast.makeText(this, "Listing created! (Backend not connected)", Toast.LENGTH_SHORT).show();
            finish();
        });
    }

    @Override
    public boolean onSupportNavigateUp() {
        finish();
        return true;
    }
}