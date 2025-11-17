//MAIN LISTING PAGE
package com.example.campusconnect12.ui.home;
import com.example.campusconnect12.ApiService;
import com.example.campusconnect12.CreateListingActivity;
import com.example.campusconnect12.FavoritesManager;
import com.example.campusconnect12.FavoritesUpdateListener;
import com.example.campusconnect12.ListingsResponse;
import com.example.campusconnect12.RecyclerViewItemDecoration;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;
import android.widget.Toast;
import android.widget.LinearLayout;

import androidx.annotation.NonNull;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.DividerItemDecoration;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.campusconnect12.ListingDetailActivity;
import com.example.campusconnect12.ListingItem;
import com.example.campusconnect12.MyAdapter;
import com.example.campusconnect12.R;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;
import retrofit2.Callback;
import retrofit2.Response;

//NOTE delete network calls, database calls, and images when back end is added
public class HomeFragment extends Fragment {
    //Listing Section
    private RecyclerView recyclerView;
    private MyAdapter adapter;
    private List<ListingItem> allItems = new ArrayList<>(); //[DEMO] DATA DELETE LATER
    private List<ListingItem> filteredItems = new ArrayList<>();

    //Pagination Section
    private TextView buttonPrev, buttonNext;
    private TextView buttonPage1, buttonPage2, buttonPage3;

    private int currentPage = 1;
    private final int itemsPerPage = 20; // Even numbers only
    private int totalPages = 1;
    private FavoritesUpdateListener favListener;

    @Override //Screen Creation
    public View onCreateView(@NonNull LayoutInflater inflater, ViewGroup container, Bundle savedInstanceState) {
        View root = inflater.inflate(R.layout.fragment_home, container, false);
        setupViews(root);
        setupAdapter();
        loadDataFromAPI();
        root.findViewById(R.id.fab_add_listing).setOnClickListener(v -> {
            Intent intent = new Intent(getActivity(), CreateListingActivity.class);
            startActivityForResult(intent, 100); // Use request code
        });
        // Listen for favorite changes
        favListener = () -> {
            if (getActivity() != null) {
                getActivity().runOnUiThread(() -> {
                    // Update favorite status for current items
                    FavoritesManager favManager = FavoritesManager.getInstance(getContext());
                    for (ListingItem item : allItems) {
                        item.setFavorite(favManager.isFavorite(item.getId()));
                    }
                    adapter.notifyDataSetChanged();
                });
            }
        };
        FavoritesManager.getInstance(getContext()).addListener(favListener);
        return root;
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        if (favListener != null) {
            FavoritesManager.getInstance(getContext()).removeListener(favListener);
        }
    }

    private void setupViews(View root) {
        recyclerView = root.findViewById(R.id.recyclerViewHome);
        recyclerView.setLayoutManager(new GridLayoutManager(getContext(), 2)); 
        recyclerView.addItemDecoration(new RecyclerViewItemDecoration(getContext(), R.drawable.recycleview_divider));

        //Button Setup
        //Prev / Next
        buttonPrev = root.findViewById(R.id.buttonPrev);
        buttonNext = root.findViewById(R.id.buttonNext);

        //Pages
        buttonPage1 = root.findViewById(R.id.buttonPage1);
        buttonPage2 = root.findViewById(R.id.buttonPage2);
        buttonPage3 = root.findViewById(R.id.buttonPage3);

        //buttonAddListing = root.findViewById(R.id.buttonAddListing); [WIP]

        //Click Handlers
        buttonPrev.setOnClickListener(v -> changePage(-1));
        buttonNext.setOnClickListener(v -> changePage(1));
        //buttonAddListing.setOnClickListener(v -> showAddListingDialog()); [WIP]

        buttonPage1.setOnClickListener(v -> {
            int page = (int) buttonPage1.getTag();
            currentPage = page;
            loadPage(currentPage);
        });
        buttonPage2.setOnClickListener(v -> {
            int page = (int) buttonPage2.getTag();
            currentPage = page;
            loadPage(currentPage);
        });
        buttonPage3.setOnClickListener(v -> {
            int page = (int) buttonPage3.getTag();
            currentPage = page;
            loadPage(currentPage);
        });
    }

    private void setupAdapter() {
        adapter = new MyAdapter(new ArrayList<>(), this::onItemClick, R.layout.item_listings_main_listings);
        recyclerView.setAdapter(adapter);
    }

    public void filterListings(String query) {
        filteredItems.clear();

        if (query.isEmpty()) {
            filteredItems.addAll(allItems);
        } else {
            String lowerQuery = query.toLowerCase();
            for (ListingItem item : allItems) {
                if (item.getTitle().toLowerCase().contains(lowerQuery) ||
                        item.getDescription().toLowerCase().contains(lowerQuery)) {
                    filteredItems.add(item);
                }
            }
        }

        totalPages = (int) Math.ceil((double) filteredItems.size() / itemsPerPage);
        currentPage = 1;
        loadPage(currentPage);
    }







    //----------------------------------------------------------------------------------------------
    // DEMO DATA
    //----------------------------------------------------------------------------------------------
    //[DEMO] Pull data from csv, it works good enough don't touch it (óᴗò);
    private void loadDataFromAPI() {
        boolean useHotspot = false; // IP ADDRESS FLAG
        String baseUrl = useHotspot
                ? "http://192.168.137.1:8080/api/"
                : "http://192.168.1.99:8080/api/";

        Retrofit retrofit = new Retrofit.Builder()
                .baseUrl(baseUrl)
                .addConverterFactory(GsonConverterFactory.create())
                .build();

        ApiService api = retrofit.create(ApiService.class);

        api.getListings().enqueue(new Callback<ListingsResponse>() {
            public void onResponse(Call<ListingsResponse> call, Response<ListingsResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().success) {
                    allItems.clear();
                    allItems.addAll(response.body().data);

                    // Sync favorite status from local storage
                    FavoritesManager favManager = FavoritesManager.getInstance(getContext());
                    for (ListingItem item : allItems) {
                        item.setFavorite(favManager.isFavorite(item.getId()));
                    }

                    filteredItems.clear();
                    filteredItems.addAll(allItems);

                    totalPages = (int) Math.ceil((double) filteredItems.size() / itemsPerPage);
                    loadPage(currentPage);

                    Toast.makeText(getContext(), "Loaded " + allItems.size() + " listings from server", Toast.LENGTH_SHORT).show();
                } else {
                    Toast.makeText(getContext(), "Failed to load listings", Toast.LENGTH_SHORT).show();
                    loadMockData(); // Fallback to CSV
                }
            }

            @Override
            public void onFailure(Call<ListingsResponse> call, Throwable t) {
                Toast.makeText(getContext(), "Connection error: " + t.getMessage(), Toast.LENGTH_LONG).show();
                loadMockData(); // Fallback to CSV
            }
        });
    }
    //[DEMO] Format data from csv, also leave as is please
    private ListingItem parseCSVLine(String line) {
        try {
            List<String> values = new ArrayList<>();
            StringBuilder currentValue = new StringBuilder();
            boolean inQuotes = false;

            for (char c : line.toCharArray()) {
                if (c == '"') {
                    inQuotes = !inQuotes;
                } else if (c == ',' && !inQuotes) {
                    values.add(currentValue.toString().trim());
                    currentValue = new StringBuilder();
                } else {
                    currentValue.append(c);
                }
            }
            values.add(currentValue.toString().trim());

            if (values.size() >= 9) {
                String title = values.get(1).replace("\"", "");
                String description = values.get(2).replace("\"", "");
                String price = values.get(4);
                String imageUrls = values.get(5);
                String username = values.get(6);
                String displayName = values.get(7).replace("\"", "");
                String profilePic = values.get(8);

                int imageResId = getImageResourceFromUrl(imageUrls);

                return new ListingItem(
                        title,
                        price,
                        description,
                        imageResId,
                        username,
                        displayName,
                        profilePic,
                        imageUrls
                );
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        return null;
    }
    //[DEMO] Convert image url to actual photo, ditto ^
    private int getImageResourceFromUrl(String imageUrls) {
        if (imageUrls != null && !imageUrls.isEmpty()) {
            String firstImage = imageUrls.split(",")[0].trim();
            switch (firstImage) {
                case "demo_image_0.png": return R.drawable.demo_image_0;
                case "demo_image_1.png": return R.drawable.demo_image_1;
                case "demo_image_2.png": return R.drawable.demo_image_2;
                case "demo_image_3.png": return R.drawable.demo_image_3;
                case "demo_image_4.png": return R.drawable.demo_image_4;
                case "demo_image_5.png": return R.drawable.demo_image_5;
                default: return R.drawable.demo_image_0;
            }
        }
        return R.drawable.demo_image_0;
    }
    //[DEMO] Fallback data, you know the drill
    private void loadMockData() {
        allItems.add(new ListingItem(
                "[!]Sample Item - Fallback",
                "$0",
                "[!]This is fallback data something broke T_T",
                R.drawable.demo_image_0,
                "demo_user",
                "Demo User",
                "demo_image_0.png",
                "demo_image_0.png,demo_image_1.png"
        ));

        // ADD THIS LINE
        filteredItems.addAll(allItems);

        totalPages = (int) Math.ceil((double) filteredItems.size() / itemsPerPage);
        loadPage(currentPage);
    }





    //----------------------------------------------------------------------------------------------
    // PAGE LAYOUT
    //----------------------------------------------------------------------------------------------
    //Page handling
    private void changePage(int direction) {
        int newPage = currentPage + direction;
        if (newPage >= 1 && newPage <= totalPages) {
            currentPage = newPage;
            loadPage(currentPage);
        }
    }
    private void loadPage(int pageNumber) {
        int start = (pageNumber - 1) * itemsPerPage;
        int end = Math.min(start + itemsPerPage, filteredItems.size()); // Use filteredItems
        List<ListingItem> pageItems = filteredItems.subList(start, end);

        adapter.updateData(pageItems);
        updatePageButtons();

        buttonPrev.setVisibility(currentPage > 1 ? View.VISIBLE : View.INVISIBLE);
        buttonNext.setVisibility(currentPage < totalPages ? View.VISIBLE : View.INVISIBLE);
    }

    private void updatePageButtons() {
        if (totalPages <= 3) {
            // Show all pages if we have 3 or fewer
            buttonPage1.setVisibility(1 <= totalPages ? View.VISIBLE : View.GONE);
            buttonPage2.setVisibility(2 <= totalPages ? View.VISIBLE : View.GONE);
            buttonPage3.setVisibility(3 <= totalPages ? View.VISIBLE : View.GONE);

            if (1 <= totalPages) {
                buttonPage1.setText("1");
                buttonPage1.setTag(1);
                buttonPage1.setSelected(1 == currentPage);
            }
            if (2 <= totalPages) {
                buttonPage2.setText("2");
                buttonPage2.setTag(2);
                buttonPage2.setSelected(2 == currentPage);
            }
            if (3 <= totalPages) {
                buttonPage3.setText("3");
                buttonPage3.setTag(3);
                buttonPage3.setSelected(3 == currentPage);
            }
        } else {
            // Show sliding window of 3 pages
            int startPage;
            if (currentPage == 1) {
                startPage = 1; // Show [1][2][3]
            } else if (currentPage == totalPages) {
                startPage = totalPages - 2; // Show [8][9][10]
            } else {
                startPage = currentPage - 1; // Show [n-1][n][n+1]
            }

            // Always show all 3 buttons for pages > 3
            buttonPage1.setVisibility(View.VISIBLE);
            buttonPage2.setVisibility(View.VISIBLE);
            buttonPage3.setVisibility(View.VISIBLE);

            // Update button texts and tags
            buttonPage1.setText(String.valueOf(startPage));
            buttonPage1.setTag(startPage);
            buttonPage1.setSelected(startPage == currentPage);

            buttonPage2.setText(String.valueOf(startPage + 1));
            buttonPage2.setTag(startPage + 1);
            buttonPage2.setSelected(startPage + 1 == currentPage);

            buttonPage3.setText(String.valueOf(startPage + 2));
            buttonPage3.setTag(startPage + 2);
            buttonPage3.setSelected(startPage + 2 == currentPage);
        }
    }










    //----------------------------------------------------------------------------------------------
    // LISTING HANDLING
    //----------------------------------------------------------------------------------------------
    //[WIP] Detailed Listing on click
    private void onItemClick(ListingItem item) {
        // New detail activity page
        Intent intent = new Intent(getActivity(), ListingDetailActivity.class);
        intent.putExtra("listing_item", item);
        startActivity(intent);

        // Slide animation
        getActivity().overridePendingTransition(R.anim.slide_in_right, R.anim.slide_out_left);
    }

    //[WIP] Create detailed Listing on click
    private void showItemDetails(ListingItem item) {
        new android.app.AlertDialog.Builder(requireContext())
                .setTitle(item.getTitle())
                .setMessage("Price: " + item.getPrice() + "\n\n" +
                        item.getDescription() + "\n\n" +
                        "Posted by: " + item.getDisplayName() + "\n" +
                        "Username: @" + item.getUsername())
                .setPositiveButton("OK", null)
                .show();
    }

    //[DEMO][WIP] Creates a new listing
    private void showAddListingDialog() {
        androidx.appcompat.app.AlertDialog.Builder builder = new androidx.appcompat.app.AlertDialog.Builder(requireContext());
        builder.setTitle("Add New Listing");

        builder.setPositiveButton("Post", (dialog, which) -> {
            ListingItem newListing = new ListingItem(
                    "New Listing " + (allItems.size() + 1),
                    "$" + (20 + allItems.size()),
                    "This is a new listing added by the user",
                    R.drawable.demo_image_0,
                    "current_user",
                    "Current User",
                    "demo_image_0.png",
                    "demo_image_0.png,demo_image_1.png"
            );

            allItems.add(0, newListing);
            totalPages = (int) Math.ceil((double) allItems.size() / itemsPerPage);
            loadPage(1);
            Toast.makeText(getContext(), "Listing posted!", Toast.LENGTH_SHORT).show();
        });

        builder.setNegativeButton("Cancel", null);
        builder.show();
    }

    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == 100 && resultCode == Activity.RESULT_OK) {
            loadDataFromAPI(); // Refresh listings
        }
    }
}