package com.example.campusconnect12;

import android.os.Bundle;
import android.widget.ImageView;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;

public class ListingDetailActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_listing_detail);

        // Get the ListingItem passed from HomeFragment
        ListingItem item = (ListingItem) getIntent().getSerializableExtra("listing_item");

        if (item != null) {
            setupViews(item);
        }
    }

    private void setupViews(ListingItem item) {
        ImageView imageView = findViewById(R.id.detail_image);
        TextView titleView = findViewById(R.id.detail_title);
        TextView priceView = findViewById(R.id.detail_price);
        TextView descriptionView = findViewById(R.id.detail_description);
        TextView sellerView = findViewById(R.id.detail_seller);

        imageView.setImageResource(item.getImageResId());
        titleView.setText(item.getTitle());
        priceView.setText(item.getPrice());
        descriptionView.setText(item.getDescription());
        sellerView.setText("Sold by: " + item.getDisplayName());
    }
}