package com.example.campusconnect12.ui.profile;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AlertDialog;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.campusconnect12.ApiService;
import com.example.campusconnect12.BasicResponse;
import com.example.campusconnect12.DeleteListingRequest;
import com.example.campusconnect12.EditListingActivity;
import com.example.campusconnect12.ListingDetailActivity;
import com.example.campusconnect12.ListingItem;
import com.example.campusconnect12.ListingsResponse;
import com.example.campusconnect12.LoginActivity;
import com.example.campusconnect12.MyAdapter;
import com.example.campusconnect12.R;
import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public class ProfileFragment extends Fragment {

    private RecyclerView recyclerView;
    private MyAdapter adapter;
    private List<ListingItem> userListings = new ArrayList<>();
    private ActivityResultLauncher<Intent> editListingLauncher;


    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater,
                             @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {

        // Create a result launcher that refreshes on edit
        editListingLauncher = registerForActivityResult(
                new ActivityResultContracts.StartActivityForResult(),
                result -> {
                    if (result.getResultCode() == Activity.RESULT_OK) {
                        loadUserListings(); // This line refreshes
                    }
                }
        );

        View view = inflater.inflate(R.layout.fragment_profile, container, false);

        // Profile header
        ImageView profileImage = view.findViewById(R.id.profile_image);
        TextView profileName = view.findViewById(R.id.profile_name);
        TextView profileEmail = view.findViewById(R.id.profile_email);
        ImageButton settingsButton = view.findViewById(R.id.settings_button);

        // TODO: Load actual user data from backend
        profileName.setText("John Doe");
        profileEmail.setText("john.doe@example.com");
        profileImage.setImageResource(R.drawable.demo_image_0);

        // Settings button click
        settingsButton.setOnClickListener(v -> showSettingsDialog());

        // New post button
        Button addListingButton = view.findViewById(R.id.button_add_listing);
        addListingButton.setOnClickListener(v -> {
            Toast.makeText(getContext(), "Create listing screen coming soon", Toast.LENGTH_SHORT).show();
            // TODO: Open CreateListingActivity
        });

        // RecyclerView setup
        recyclerView = view.findViewById(R.id.listings_recycler);
        recyclerView.setLayoutManager(new LinearLayoutManager(getContext()));

        loadUserListings();

        adapter = new MyAdapter(userListings, item -> {
            showEditDeleteDialog(item);
        }, R.layout.item_listings_profile);

        recyclerView.setAdapter(adapter);

        return view;
    }

    @Override
    public void onResume() {
        super.onResume();
        loadUserListings(); // Refresh every time you come back to profile
    }

    private void loadUserListings() {
        boolean useHotspot = false;
        String baseUrl = useHotspot
                ? "http://192.168.137.1:8080/api/"
                : "http://192.168.1.99:8080/api/";

        Retrofit retrofit = new Retrofit.Builder()
                .baseUrl(baseUrl)
                .addConverterFactory(GsonConverterFactory.create())
                .build();

        ApiService api = retrofit.create(ApiService.class);

        // Get ALL listings and filter for current user
        api.getListings().enqueue(new Callback<ListingsResponse>() {
            @Override
            public void onResponse(Call<ListingsResponse> call, Response<ListingsResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().success) {
                    userListings.clear();
                    // TODO: Get actual user_id from Firebase - for now showing user 1 and 2
                    for (ListingItem item : response.body().data) {
                        // Filter by user_id - change this when you add real auth
                        if (item.getUserId() == 1 || item.getUserId() == 2) {
                            userListings.add(item);
                        }
                    }
                    adapter.notifyDataSetChanged();
                } else {
                    Toast.makeText(getContext(), "Failed to load listings", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<ListingsResponse> call, Throwable t) {
                Toast.makeText(getContext(), "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void showEditDeleteDialog(ListingItem item) {
        new AlertDialog.Builder(requireContext())
                .setTitle(item.getTitle())
                .setItems(new String[]{"Edit", "Delete"}, (dialog, which) -> {
                    if (which == 0) {
                        // Edit
                        Intent intent = new Intent(getActivity(), EditListingActivity.class);
                        intent.putExtra("listing_item", item);
                        editListingLauncher.launch(intent);
                    } else {
                        // Delete
                        showDeleteConfirmation(item);
                    }
                })
                .show();
    }

    private void showDeleteConfirmation(ListingItem item) {
        new AlertDialog.Builder(requireContext())
                .setTitle("Delete Listing")
                .setMessage("Are you sure you want to delete \"" + item.getTitle() + "\"?")
                .setPositiveButton("Delete", (dialog, which) -> {
                    deleteListing(item);
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void deleteListing(ListingItem item) {
        boolean useHotspot = false;
        String baseUrl = useHotspot
                ? "http://192.168.137.1:8080/api/"
                : "http://192.168.1.99:8080/api/";

        Retrofit retrofit = new Retrofit.Builder()
                .baseUrl(baseUrl)
                .addConverterFactory(GsonConverterFactory.create())
                .build();

        ApiService api = retrofit.create(ApiService.class);
        DeleteListingRequest request = new DeleteListingRequest(item.getId());

        api.deleteListing(request).enqueue(new Callback<BasicResponse>() {
            @Override
            public void onResponse(Call<BasicResponse> call, Response<BasicResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().success) {
                    int position = userListings.indexOf(item);
                    if (position != -1) {
                        userListings.remove(position);
                        adapter.notifyItemRemoved(position);
                        adapter.notifyItemRangeChanged(position, userListings.size());
                    }
                    Toast.makeText(getContext(), "Deleted successfully", Toast.LENGTH_SHORT).show();
                } else {
                    Toast.makeText(getContext(), "Failed to delete", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<BasicResponse> call, Throwable t) {
                Toast.makeText(getContext(), "Error: " + t.getMessage(), Toast.LENGTH_LONG).show();
            }
        });
    }

    private void showSettingsDialog() {
        new AlertDialog.Builder(requireContext())
                .setTitle("Settings")
                .setItems(new String[]{
                        "Edit Profile Picture",
                        "Edit Username",
                        "Edit Email",
                        "Sign Out",
                        "Delete Account"
                }, (dialog, which) -> {
                    switch (which) {
                        case 0: // Edit Profile Picture
                            Toast.makeText(getContext(), "Profile pic edit coming soon", Toast.LENGTH_SHORT).show();
                            break;
                        case 1: // Edit Username
                            showEditUsernameDialog();
                            break;
                        case 2: // Edit Email
                            showEditEmailDialog();
                            break;
                        case 3: // Sign Out
                            signOut();
                            break;
                        case 4: // Delete Account
                            showDeleteAccountDialog();
                            break;
                    }
                })
                .show();
    }

    private void showEditUsernameDialog() {
        // TODO: Add edit text dialog for username
        Toast.makeText(getContext(), "Username edit coming soon", Toast.LENGTH_SHORT).show();
    }

    private void showEditEmailDialog() {
        // TODO: Add edit text dialog for email
        Toast.makeText(getContext(), "Email edit coming soon", Toast.LENGTH_SHORT).show();
    }

    private void signOut() {
        new AlertDialog.Builder(requireContext())
                .setTitle("Sign Out")
                .setMessage("Are you sure you want to sign out?")
                .setPositiveButton("Yes", (dialog, which) -> {
                    // TODO: Sign out from backend/Firebase
                    Intent intent = new Intent(getActivity(), LoginActivity.class);
                    intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                    startActivity(intent);
                    getActivity().finish();
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void showDeleteAccountDialog() {
        new AlertDialog.Builder(requireContext())
                .setTitle("Delete Account")
                .setMessage("This action cannot be undone. Are you sure?")
                .setPositiveButton("Delete", (dialog, which) -> {
                    // TODO: Delete account from backend
                    Toast.makeText(getContext(), "Account deleted", Toast.LENGTH_SHORT).show();
                    Intent intent = new Intent(getActivity(), LoginActivity.class);
                    intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                    startActivity(intent);
                    getActivity().finish();
                })
                .setNegativeButton("Cancel", null)
                .show();
    }
}