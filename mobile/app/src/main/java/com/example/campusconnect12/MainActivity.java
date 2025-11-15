package com.example.campusconnect12;

import android.content.Intent;
import android.os.Bundle;
import android.view.Menu;
import android.view.MenuItem;
import android.view.View;
import android.widget.ImageView;
import android.widget.TextView;

import com.google.android.material.navigation.NavigationView;

import androidx.appcompat.app.AlertDialog;
import androidx.fragment.app.Fragment;
import androidx.navigation.NavController;
import androidx.navigation.Navigation;
import androidx.navigation.ui.AppBarConfiguration;
import androidx.navigation.ui.NavigationUI;
import androidx.drawerlayout.widget.DrawerLayout;
import androidx.appcompat.app.AppCompatActivity;

import com.example.campusconnect12.databinding.ActivityMainBinding;

import java.util.List;

public class MainActivity extends AppCompatActivity {

    private AppBarConfiguration mAppBarConfiguration;
    private ActivityMainBinding binding;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        binding = ActivityMainBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());
        setSupportActionBar(binding.appBarMain.toolbar);

        DrawerLayout drawer = binding.drawerLayout;
        NavigationView navigationView = binding.navView;

        // Setup NavController
        NavController navController = Navigation.findNavController(this, R.id.nav_host_fragment_content_main);
        mAppBarConfiguration = new AppBarConfiguration.Builder(
                R.id.nav_home, R.id.nav_fav, R.id.nav_messages, R.id.nav_listings, R.id.nav_notifications, R.id.nav_profile)
                .setOpenableLayout(drawer)
                .build();
        NavigationUI.setupActionBarWithNavController(this, navController, mAppBarConfiguration);
        navController.addOnDestinationChangedListener((controller, destination, arguments) -> {
            invalidateOptionsMenu(); // Refresh menu when page changes
        });

        // Handle navigation item clicks manually
        navigationView.findViewById(R.id.nav_home).setOnClickListener(v -> {
            navController.navigate(R.id.nav_home);
            drawer.closeDrawers();
        });
        navigationView.findViewById(R.id.nav_fav).setOnClickListener(v -> {
            navController.navigate(R.id.nav_fav);
            drawer.closeDrawers();
        });
        navigationView.findViewById(R.id.nav_messages).setOnClickListener(v -> {
            navController.navigate(R.id.nav_messages);
            drawer.closeDrawers();
        });
        navigationView.findViewById(R.id.nav_listings).setOnClickListener(v -> {
            navController.navigate(R.id.nav_listings);
            drawer.closeDrawers();
        });
        navigationView.findViewById(R.id.nav_notifications).setOnClickListener(v -> {
            navController.navigate(R.id.nav_notifications);
            drawer.closeDrawers();
        });
        navigationView.findViewById(R.id.nav_profile).setOnClickListener(v -> {
            navController.navigate(R.id.nav_profile);
            drawer.closeDrawers();
        });

        // Handle sign out
        navigationView.findViewById(R.id.nav_sign_out).setOnClickListener(v -> {
            // TODO: Add Firebase sign out later
            new AlertDialog.Builder(this)
                    .setTitle("Sign Out")
                    .setMessage("Are you sure you want to sign out?")
                    .setPositiveButton("Yes", (dialog, which) -> {
                        // User clicked Yes - redirect to login
                        Intent intent = new Intent(MainActivity.this, LoginActivity.class);
                        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                        startActivity(intent);
                        finish();
                    })
                    .setNegativeButton("Cancel", null)
                    .show();

            drawer.closeDrawers();
        });

        // Update nav header with user info
        navigationView.post(() -> {
            View headerView = navigationView.getHeaderView(0);
            if (headerView != null) {
                ImageView profileImage = headerView.findViewById(R.id.profile_image);
                TextView profileName = headerView.findViewById(R.id.profile_name);
                TextView profileEmail = headerView.findViewById(R.id.profile_email);

                // TODO: Replace with actual user data from Firebase/backend
                profileName.setText("John Doe");
                profileEmail.setText("john.doe@example.com");
                profileImage.setImageResource(R.drawable.demo_image_0);
            }
        });
    }

    @Override
    public boolean onSupportNavigateUp() {
        NavController navController = Navigation.findNavController(this, R.id.nav_host_fragment_content_main);
        return NavigationUI.navigateUp(navController, mAppBarConfiguration)
                || super.onSupportNavigateUp();
    }

    @Override
    public boolean onCreateOptionsMenu(Menu menu) {
        getMenuInflater().inflate(R.menu.main, menu);

        MenuItem searchItem = menu.findItem(R.id.action_search);
        if (searchItem != null) {
            androidx.appcompat.widget.SearchView searchView =
                    (androidx.appcompat.widget.SearchView) searchItem.getActionView();

            if (searchView != null) {
                searchView.setQueryHint("Search listings...");

                searchView.setOnQueryTextListener(new androidx.appcompat.widget.SearchView.OnQueryTextListener() {
                    @Override
                    public boolean onQueryTextSubmit(String query) {
                        searchInHomeFragment(query);
                        return true;
                    }

                    @Override
                    public boolean onQueryTextChange(String newText) {
                        searchInHomeFragment(newText);
                        return true;
                    }
                });
            }
        }

        return true;
    }

    @Override
    public boolean onPrepareOptionsMenu(Menu menu) {
        MenuItem searchItem = menu.findItem(R.id.action_search);

        if (searchItem != null) {
            // Only show search on home fragment
            Fragment navHostFragment = getSupportFragmentManager().findFragmentById(R.id.nav_host_fragment_content_main);
            if (navHostFragment != null) {
                List<Fragment> fragments = navHostFragment.getChildFragmentManager().getFragments();
                boolean isHomeFragment = !fragments.isEmpty() &&
                        fragments.get(0) instanceof com.example.campusconnect12.ui.home.HomeFragment;
                searchItem.setVisible(isHomeFragment);
            }
        }

        return super.onPrepareOptionsMenu(menu);
    }

    private void searchInHomeFragment(String query) {
        Fragment navHostFragment = getSupportFragmentManager().findFragmentById(R.id.nav_host_fragment_content_main);
        if (navHostFragment != null) {
            List<Fragment> fragments = navHostFragment.getChildFragmentManager().getFragments();
            if (!fragments.isEmpty() && fragments.get(0) instanceof com.example.campusconnect12.ui.home.HomeFragment) {
                ((com.example.campusconnect12.ui.home.HomeFragment) fragments.get(0)).filterListings(query);
            }
        }
    }
}