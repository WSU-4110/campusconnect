package com.example.campusconnect12.ui.fav;

import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.campusconnect12.ApiService;
import com.example.campusconnect12.FavListingAdapter;
import com.example.campusconnect12.FavoritesManager;
import com.example.campusconnect12.FavoritesUpdateListener;
import com.example.campusconnect12.ListingDetailActivity;
import com.example.campusconnect12.ListingItem;
import com.example.campusconnect12.ListingsResponse;
import com.example.campusconnect12.MyAdapter;
import com.example.campusconnect12.R;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public class FavFragment extends Fragment {

    private RecyclerView recyclerView;
    private MyAdapter adapter;
    private List<ListingItem> favoriteItems = new ArrayList<>();
    private FavoritesUpdateListener favListener;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater,
                             @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_fav, container, false);

        recyclerView = view.findViewById(R.id.recyclerView);
        recyclerView.setLayoutManager(new LinearLayoutManager(getContext()));

        // Load favorite items (for now, just use some demo data marked as favorite)
        loadFavorites();

        adapter = new MyAdapter(favoriteItems, item -> {
            Intent intent = new Intent(getActivity(), ListingDetailActivity.class);
            intent.putExtra("listing_item", item);
            startActivity(intent);
        }, R.layout.item_listings_fav);

        recyclerView.setAdapter(adapter);

        // Listen for favorite changes
        favListener = () -> {
            if (getActivity() != null) {
                getActivity().runOnUiThread(() -> {
                    loadFavorites();
                });
            }
        };
        FavoritesManager.getInstance(getContext()).addListener(favListener);

        return view;
    }

    @Override
    public void onResume() {
        super.onResume();
        loadFavorites(); // Refresh when user returns to this tab
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        if (favListener != null) {
            FavoritesManager.getInstance(getContext()).removeListener(favListener);
        }
    }

    private void loadFavorites() {
        FavoritesManager favManager = FavoritesManager.getInstance(getContext());
        Set<String> favIds = favManager.getAllFavoriteIds();

        if (favIds.isEmpty()) {
            // No favorites yet
            favoriteItems.clear();
            if (adapter != null) {
                adapter.notifyDataSetChanged();
            }
            return;
        }

        // Load all listings from API
        boolean useHotspot = false;
        String baseUrl = useHotspot
                ? "http://192.168.137.1:8080/api/"
                : "http://192.168.1.99:8080/api/";

        Retrofit retrofit = new Retrofit.Builder()
                .baseUrl(baseUrl)
                .addConverterFactory(GsonConverterFactory.create())
                .build();

        ApiService api = retrofit.create(ApiService.class);

        api.getListings().enqueue(new Callback<ListingsResponse>() {
            @Override
            public void onResponse(Call<ListingsResponse> call, Response<ListingsResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().success) {
                    favoriteItems.clear();
                    // Filter only favorited items
                    for (ListingItem item : response.body().data) {
                        if (favIds.contains(String.valueOf(item.getId()))) {
                            item.setFavorite(true);
                            favoriteItems.add(item);
                        }
                    }
                    if (adapter != null) {
                        adapter.notifyDataSetChanged();
                    }
                }
            }

            @Override
            public void onFailure(Call<ListingsResponse> call, Throwable t) {
                Toast.makeText(getContext(), "Failed to load favorites: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}