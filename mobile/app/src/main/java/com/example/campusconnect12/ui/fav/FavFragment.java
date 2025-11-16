package com.example.campusconnect12.ui.fav;

import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.campusconnect12.FavListingAdapter;
import com.example.campusconnect12.ListingDetailActivity;
import com.example.campusconnect12.ListingItem;
import com.example.campusconnect12.MyAdapter;
import com.example.campusconnect12.R;
import java.util.ArrayList;
import java.util.List;

public class FavFragment extends Fragment {

    private RecyclerView recyclerView;
    private FavListingAdapter adapter;
    private List<ListingItem> favoriteItems = new ArrayList<>();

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

        adapter = new FavListingAdapter(favoriteItems, item -> {
            Intent intent = new Intent(getActivity(), ListingDetailActivity.class);
            intent.putExtra("listing_item", item);
            startActivity(intent);
        }, R.layout.item_listings_fav);

        recyclerView.setAdapter(adapter);

        return view;
    }

    // TODO add real data
    private void loadFavorites() {
        // Randomly pick 5 items from demo data
        favoriteItems.add(new ListingItem(
                "Favorite Bike",
                "$75",
                "Great condition bike",
                R.drawable.demo_image_1,
                "user1",
                "Alice Johnson",
                "demo_image_1.png",
                "demo_image_1.png,demo_image_2.png"
        ));
        favoriteItems.get(0).setFavorite(true);

        favoriteItems.add(new ListingItem(
                "Textbook - Physics",
                "$40",
                "Used but good",
                R.drawable.demo_image_3,
                "user2",
                "Bob Smith",
                "demo_image_3.png",
                "demo_image_3.png"
        ));
        favoriteItems.get(1).setFavorite(true);

        favoriteItems.add(new ListingItem(
                "Gaming Chair",
                "$120",
                "Super comfortable",
                R.drawable.demo_image_4,
                "user3",
                "Carol White",
                "demo_image_4.png",
                "demo_image_4.png,demo_image_5.png"
        ));
        favoriteItems.get(2).setFavorite(true);

        favoriteItems.add(new ListingItem(
                "Mini Fridge",
                "$60",
                "Perfect for dorms",
                R.drawable.demo_image_2,
                "user4",
                "Dave Brown",
                "demo_image_2.png",
                "demo_image_2.png"
        ));
        favoriteItems.get(3).setFavorite(true);

        favoriteItems.add(new ListingItem(
                "Desk Lamp",
                "$15",
                "LED, adjustable",
                R.drawable.demo_image_0,
                "user5",
                "Eve Davis",
                "demo_image_0.png",
                "demo_image_0.png"
        ));
        favoriteItems.get(4).setFavorite(true);
    }
}