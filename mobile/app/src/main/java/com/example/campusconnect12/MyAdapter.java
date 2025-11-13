package com.example.campusconnect12;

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

import java.util.ArrayList;
import java.util.List;

public class MyAdapter extends RecyclerView.Adapter<MyAdapter.ViewHolder> {

    private List<ListingItem> dataList;
    private final OnItemClickListener itemClickListener;

    public interface OnItemClickListener {
        void onItemClick(ListingItem item);
    }

    public MyAdapter(List<ListingItem> dataList, OnItemClickListener listener) {
        this.dataList = dataList;
        this.itemClickListener = listener;
    }

    public void updateData(List<ListingItem> newData) {
        this.dataList = new ArrayList<>(newData);
        notifyDataSetChanged();
    }

    public static class ViewHolder extends RecyclerView.ViewHolder {
        ImageView imageViewItem;
        TextView textViewTitle, textViewPrice, textViewDescription;
        ImageButton favButton;

        public ViewHolder(@NonNull View itemView) {
            super(itemView);
            imageViewItem = itemView.findViewById(R.id.imageViewItem);
            textViewTitle = itemView.findViewById(R.id.textViewTitle);
            textViewPrice = itemView.findViewById(R.id.textViewPrice);
            textViewDescription = itemView.findViewById(R.id.textViewDescription);
            favButton = itemView.findViewById(R.id.buttonFavorite);
        }
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(parent.getContext())
                .inflate(R.layout.item_listing, parent, false);

        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        ListingItem item = dataList.get(position);

        holder.imageViewItem.setImageResource(item.getImageResId());
        holder.textViewTitle.setText(item.getTitle());
        holder.textViewPrice.setText(item.getPrice());
        holder.textViewDescription.setText(item.getDescription());

        holder.itemView.setOnClickListener(v -> {
            itemClickListener.onItemClick(item);
        });

        /*Gradient on text*/
        holder.textViewDescription.post(() -> {
            Layout layout = holder.textViewDescription.getLayout();
            if (layout != null && layout.getLineCount() > 3) {
                holder.textViewDescription.setForeground(ContextCompat.getDrawable(holder.itemView.getContext(), R.drawable.gradient_foreground));
            } else {
                holder.textViewDescription.setForeground(null);
            }
        });

        /* Star Fav Button */
        holder.favButton.setSelected(item.isFavorite());
        holder.favButton.setOnClickListener(v -> {
            boolean newState = !item.isFavorite();
            item.setFavorite(newState);
            holder.favButton.setSelected(newState);
        });
        // Confirm unfav
        holder.favButton.setOnClickListener(v -> {
            if (item.isFavorite()) {
                // Show confirmation dialog
                new androidx.appcompat.app.AlertDialog.Builder(holder.itemView.getContext())
                        .setTitle("Remove from Favorites")
                        .setMessage("Are you sure you want to remove this from favorites?")
                        .setPositiveButton("Yes", (dialog, which) -> {
                            item.setFavorite(false);
                            holder.favButton.setSelected(false);

                            // Remove from list and update UI
                            dataList.remove(position);
                            notifyItemRemoved(position);
                            notifyItemRangeChanged(position, dataList.size());

                            // TODO: Tell backend to unfavorite
                        })
                        .setNegativeButton("Cancel", null)
                        .show();
            } else {
                // Add to favorites
                item.setFavorite(true);
                holder.favButton.setSelected(true);
                // TODO: Tell backend to favorite
            }
        });
    }

    @Override
    public int getItemCount() {
        return dataList.size();
    }
}