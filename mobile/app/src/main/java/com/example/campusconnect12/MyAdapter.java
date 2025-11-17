package com.example.campusconnect12;

import android.content.Intent;
import android.text.Layout;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;

import java.util.ArrayList;
import java.util.List;

public class MyAdapter extends RecyclerView.Adapter<MyAdapter.ViewHolder> {

    private List<ListingItem> dataList;
    private final OnItemClickListener itemClickListener;
    private int layoutResId;

    public interface OnItemClickListener {
        void onItemClick(ListingItem item);
    }

    public MyAdapter(List<ListingItem> dataList, OnItemClickListener listener, int layoutResId) {
        this.dataList = dataList;
        this.itemClickListener = listener;
        this.layoutResId = layoutResId;
    }

    public void updateData(List<ListingItem> newData) {
        this.dataList = new ArrayList<>(newData);
        notifyDataSetChanged();
    }

    public static class ViewHolder extends RecyclerView.ViewHolder {
        ImageView imageViewItem;
        TextView textViewTitle, textViewPrice, textViewDescription;
        ImageButton favButton;
        ImageButton editButton;

        public ViewHolder(@NonNull View itemView) {
            super(itemView);
            imageViewItem = itemView.findViewById(R.id.imageViewItem);
            textViewTitle = itemView.findViewById(R.id.textViewTitle);
            textViewPrice = itemView.findViewById(R.id.textViewPrice);
            textViewDescription = itemView.findViewById(R.id.textViewDescription); // May be null
            favButton = itemView.findViewById(R.id.buttonFavorite);
            editButton = itemView.findViewById(R.id.buttonEdit);
        }
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(parent.getContext())
                .inflate(layoutResId, parent, false); // Use passed layout
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        ListingItem item = dataList.get(position);

        // Only set if views exist in layout
        if (holder.imageViewItem != null) {
            String imageUrl = item.getImageUrls();

            // Debug log
            android.util.Log.d("MyAdapter", "Loading image for: " + item.getTitle() + " | URL: " + imageUrl);

            if (imageUrl != null && !imageUrl.isEmpty() && imageUrl.startsWith("http")) {
                // Load from URL
                Glide.with(holder.itemView.getContext())
                        .load(imageUrl)
                        .placeholder(R.drawable.placeholder_image)
                        .error(R.drawable.demo_image_0)
                        .into(holder.imageViewItem);
            } else {
                // Always show placeholder if no URL
                holder.imageViewItem.setImageResource(R.drawable.placeholder_image);
            }
        }

        if (holder.textViewTitle != null) {
            holder.textViewTitle.setText(item.getTitle());
        }

        if (holder.textViewPrice != null) {
            holder.textViewPrice.setText(item.getPrice());
        }

        if (holder.textViewDescription != null) {
            holder.textViewDescription.setText(item.getDescription());

            // TODO delete this
            // Gradient on text
            holder.textViewDescription.post(() -> {
                Layout layout = holder.textViewDescription.getLayout();
                if (layout != null && layout.getLineCount() > 3) {
                    holder.textViewDescription.setForeground(ContextCompat.getDrawable(holder.itemView.getContext(), R.drawable.gradient_foreground));
                } else {
                    holder.textViewDescription.setForeground(null);
                }
            });
        }

        // Only set edit button if it exists (for profile layout)
        if (holder.editButton != null) {
            holder.editButton.setOnClickListener(v -> {
                Intent intent = new Intent(holder.itemView.getContext(), com.example.campusconnect12.EditListingActivity.class);
                intent.putExtra("listing_item", item);
                holder.itemView.getContext().startActivity(intent);
            });
        }

        holder.itemView.setOnClickListener(v -> {
            itemClickListener.onItemClick(item);
        });

        /* Star Fav Button */
        if (holder.favButton != null) {
            FavoritesManager favManager = FavoritesManager.getInstance(holder.itemView.getContext());
            boolean isFav = favManager.isFavorite(item.getId());
            item.setFavorite(isFav);
            holder.favButton.setSelected(isFav);

            holder.favButton.setOnClickListener(v -> {
                // Check if we're on the fav page layout
                boolean isFavPage = (layoutResId == R.layout.item_listings_fav);

                if (isFavPage && item.isFavorite()) {
                    // Show confirmation popup on fav page when removing
                    new android.app.AlertDialog.Builder(holder.itemView.getContext())
                            .setTitle("Remove from favorites?")
                            .setMessage("Remove \"" + item.getTitle() + "\" from your favorites?")
                            .setPositiveButton("Remove", (dialog, which) -> {
                                boolean newState = favManager.toggleFavorite(item.getId());
                                item.setFavorite(newState);
                                holder.favButton.setSelected(newState);
                            })
                            .setNegativeButton("Cancel", null)
                            .show();
                } else {
                    // Just toggle without popup on other pages
                    boolean newState = favManager.toggleFavorite(item.getId());
                    item.setFavorite(newState);
                    holder.favButton.setSelected(newState);
                }
            });
        }

    }

    @Override
    public int getItemCount() {
        return dataList.size();
    }
}