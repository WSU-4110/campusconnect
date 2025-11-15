package com.example.campusconnect12.ui.profile;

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
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AlertDialog;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.campusconnect12.EditListingActivity;
import com.example.campusconnect12.ListingDetailActivity;
import com.example.campusconnect12.ListingItem;
import com.example.campusconnect12.LoginActivity;
import com.example.campusconnect12.MyAdapter;
import com.example.campusconnect12.R;
import java.util.ArrayList;
import java.util.List;

public class ProfileFragment extends Fragment {

    private RecyclerView recyclerView;
    private MyAdapter adapter;
    private List<ListingItem> userListings = new ArrayList<>();

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater,
                             @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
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

    private void loadUserListings() {
        // TODO: Load user's actual listings from backend
        userListings.add(new ListingItem(
                "My Bike",
                "$50",
                "Great condition",
                R.drawable.demo_image_1,
                "current_user",
                "John Doe",
                "demo_image_1.png",
                "demo_image_1.png"
        ));

        userListings.add(new ListingItem(
                "Textbook",
                "$30",
                "Barely used",
                R.drawable.demo_image_2,
                "current_user",
                "John Doe",
                "demo_image_2.png",
                "demo_image_2.png"
        ));
    }

    private void showEditDeleteDialog(ListingItem item) {
        new AlertDialog.Builder(requireContext())
                .setTitle(item.getTitle())
                .setItems(new String[]{"Edit", "Delete"}, (dialog, which) -> {
                    if (which == 0) {
                        // Edit
                        Intent intent = new Intent(getActivity(), EditListingActivity.class);
                        intent.putExtra("listing_item", item);
                        startActivity(intent);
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
                    int position = userListings.indexOf(item);
                    if (position != -1) {
                        userListings.remove(position);
                        adapter.notifyItemRemoved(position);
                        adapter.notifyItemRangeChanged(position, userListings.size());
                    }
                    Toast.makeText(getContext(), "Deleted", Toast.LENGTH_SHORT).show();
                    // TODO: Delete from backend
                })
                .setNegativeButton("Cancel", null)
                .show();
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