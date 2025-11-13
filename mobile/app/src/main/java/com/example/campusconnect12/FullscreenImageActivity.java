package com.example.campusconnect12;

import android.os.Bundle;
import android.view.View;
import androidx.appcompat.app.AppCompatActivity;
import androidx.viewpager2.widget.ViewPager2;

public class FullscreenImageActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_fullscreen_image);

        int[] images = getIntent().getIntArrayExtra("images");
        int position = getIntent().getIntExtra("position", 0);

        ViewPager2 viewPager = findViewById(R.id.fullscreen_viewpager);

        ImagePagerAdapter adapter = new ImagePagerAdapter(images, pos -> {
            // Click to close fullscreen
            finish();
        });

        viewPager.setAdapter(adapter);
        viewPager.setCurrentItem(position, false);

        // Make it fullscreen
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN |
                        View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        );
    }
}