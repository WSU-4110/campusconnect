package com.example.campusconnect12;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.viewpager2.widget.ViewPager2;

import com.bumptech.glide.Glide;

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

        // Image setup - just show placeholder for now
        viewPager = findViewById(R.id.image_viewpager);
        dotsContainer = findViewById(R.id.dots_container);

        String imageUrl = item.getImageUrls();

        if (imageUrl != null && !imageUrl.isEmpty() && imageUrl.startsWith("http")) {
            // Load image from URL using Glide into the ViewPager as ImageView
            // Since ViewPager2 can't directly load URLs, we'll hide it and show a simple ImageView
            viewPager.setVisibility(View.GONE);
            dotsContainer.setVisibility(View.GONE);

            // Create an ImageView dynamically since layout doesn't have one for single images
            ImageView singleImageView = new ImageView(this);
            singleImageView.setLayoutParams(new ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    (int) (350 * getResources().getDisplayMetrics().density)
            ));
            singleImageView.setScaleType(ImageView.ScaleType.CENTER_CROP);

            Glide.with(this)
                    .load(imageUrl)
                    .placeholder(R.drawable.demo_image_0)
                    .error(R.drawable.demo_image_0)
                    .into(singleImageView);

            // Add to parent layout
            ViewGroup parent = (ViewGroup) viewPager.getParent();
            parent.addView(singleImageView, 0);

        } else {
            // Always use drawable placeholder
            int[] images = new int[]{R.drawable.demo_image_0};
            ImagePagerAdapter adapter = new ImagePagerAdapter(images, position -> {
                openFullscreenImage(images, position);
            });
            viewPager.setAdapter(adapter);
            setupDots(1); // Only 1 dot since we have 1 image

            viewPager.registerOnPageChangeCallback(new ViewPager2.OnPageChangeCallback() {
                @Override
                public void onPageSelected(int position) {
                    updateDots(position);
                }
            });
        }

        // Message Seller button
        findViewById(R.id.button_contact).setOnClickListener(v -> {
            Intent intent = new Intent(this, ChatActivity.class);
            intent.putExtra("chat_name", item.getDisplayName());
            intent.putExtra("profile_pic", item.getImageResId());
            startActivity(intent);
        });

        // Favorite button
        View favButton = findViewById(R.id.buttonFavorite);
        if (favButton != null) {
            FavoritesManager favManager = FavoritesManager.getInstance(this);
            boolean isFav = favManager.isFavorite(item.getId());
            favButton.setSelected(isFav);

            favButton.setOnClickListener(v -> {
                boolean newState = favManager.toggleFavorite(item.getId());
                favButton.setSelected(newState);
                Toast.makeText(this, newState ? "Added to favorites" : "Removed from favorites", Toast.LENGTH_SHORT).show();
            });
        }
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