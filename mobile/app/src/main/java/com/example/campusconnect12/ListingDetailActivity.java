package com.example.campusconnect12;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.viewpager2.widget.ViewPager2;

public class ListingDetailActivity extends AppCompatActivity {

    private ViewPager2 viewPager;
    private LinearLayout dotsContainer;
    private ImageView[] dots;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_listing_detail);

        ListingItem item = (ListingItem) getIntent().getSerializableExtra("listing_item");

        if (item != null) {
            setupViews(item);
        }
        if (getSupportActionBar() != null) {
            getSupportActionBar().setDisplayHomeAsUpEnabled(true);
        }
    }
    @Override
    public boolean onSupportNavigateUp() {
        finish();
        return true;
    }

    private void setupViews(ListingItem item) {
        // Text views
        TextView titleView = findViewById(R.id.detail_title);
        TextView priceView = findViewById(R.id.detail_price);
        TextView descriptionView = findViewById(R.id.detail_description);
        TextView sellerView = findViewById(R.id.detail_seller);

        titleView.setText(item.getTitle());
        priceView.setText(item.getPrice());
        descriptionView.setText(item.getDescription());
        sellerView.setText("Sold by: " + item.getDisplayName());

        // Image ViewPager setup
        viewPager = findViewById(R.id.image_viewpager);
        dotsContainer = findViewById(R.id.dots_container);

        // Get all images from the item
        int[] images = item.getImageResIdArray();

        ImagePagerAdapter adapter = new ImagePagerAdapter(images, position -> {
            openFullscreenImage(images, position);
        });

        viewPager.setAdapter(adapter);
        setupDots(images.length);

        viewPager.registerOnPageChangeCallback(new ViewPager2.OnPageChangeCallback() {
            @Override
            public void onPageSelected(int position) {
                updateDots(position);
            }
        });

        // Add Message Seller button handler
        findViewById(R.id.button_contact).setOnClickListener(v -> {
            Intent intent = new Intent(this, ChatActivity.class);
            intent.putExtra("chat_name", item.getDisplayName());
            intent.putExtra("profile_pic", item.getImageResId());
            startActivity(intent);
        });
    }

    private void openFullscreenImage(int[] images, int position) {
        Intent intent = new Intent(this, FullscreenImageActivity.class);
        intent.putExtra("images", images);
        intent.putExtra("position", position);
        startActivity(intent);
    }

    private void setupDots(int count) {
        dots = new ImageView[count];
        dotsContainer.removeAllViews();

        for (int i = 0; i < count; i++) {
            dots[i] = new ImageView(this);
            dots[i].setImageDrawable(ContextCompat.getDrawable(this, R.drawable.ic_dot_inactive));

            LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
            );
            params.setMargins(8, 0, 8, 0);

            dotsContainer.addView(dots[i], params);
        }

        if (dots.length > 0) {
            dots[0].setImageDrawable(ContextCompat.getDrawable(this, R.drawable.ic_dot_active));
        }
    }

    private void updateDots(int position) {
        for (int i = 0; i < dots.length; i++) {
            if (i == position) {
                dots[i].setImageDrawable(ContextCompat.getDrawable(this, R.drawable.ic_dot_active));
            } else {
                dots[i].setImageDrawable(ContextCompat.getDrawable(this, R.drawable.ic_dot_inactive));
            }
        }
    }
}