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

        public ViewHolder(@NonNull View itemView) {
            super(itemView);
            imageViewItem = itemView.findViewById(R.id.imageViewItem);
            textViewTitle = itemView.findViewById(R.id.textViewTitle);
            textViewPrice = itemView.findViewById(R.id.textViewPrice);
            textViewDescription = itemView.findViewById(R.id.textViewDescription); // May be null
            favButton = itemView.findViewById(R.id.buttonFavorite);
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
            holder.imageViewItem.setImageResource(item.getImageResId());
        }

        if (holder.textViewTitle != null) {
            holder.textViewTitle.setText(item.getTitle());
        }

        if (holder.textViewPrice != null) {
            holder.textViewPrice.setText(item.getPrice());
        }

        if (holder.textViewDescription != null) {
            holder.textViewDescription.setText(item.getDescription());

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

        holder.itemView.setOnClickListener(v -> {
            itemClickListener.onItemClick(item);
        });

        /* Star Fav Button - only if it exists */
        if (holder.favButton != null) {
            holder.favButton.setSelected(item.isFavorite());

            holder.favButton.setOnClickListener(v -> {
                if (item.isFavorite()) {
                    new androidx.appcompat.app.AlertDialog.Builder(holder.itemView.getContext())
                            .setTitle("Remove from Favorites")
                            .setMessage("Are you sure you want to remove this from favorites?")
                            .setPositiveButton("Yes", (dialog, which) -> {
                                item.setFavorite(false);
                                holder.favButton.setSelected(false);
                                dataList.remove(position);
                                notifyItemRemoved(position);
                                notifyItemRangeChanged(position, dataList.size());
                            })
                            .setNegativeButton("Cancel", null)
                            .show();
                } else {
                    item.setFavorite(true);
                    holder.favButton.setSelected(true);
                }
            });
        }
    }

    @Override
    public int getItemCount() {
        return dataList.size();
    }
}