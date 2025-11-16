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
import java.util.ArrayList;
import java.util.List;

public class FavListingAdapter extends RecyclerView.Adapter<FavListingAdapter.ViewHolder> {

    private List<ListingItem> dataList;
    private final OnItemClickListener itemClickListener;
    private int layoutResId;

    public interface OnItemClickListener {
        void onItemClick(ListingItem item);
    }

    public FavListingAdapter(List<ListingItem> dataList, OnItemClickListener listener, int layoutResId) {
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
            textViewDescription = itemView.findViewById(R.id.textViewDescription);
            favButton = itemView.findViewById(R.id.buttonFavorite);
            editButton = itemView.findViewById(R.id.buttonEdit);
        }
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(parent.getContext())
                .inflate(layoutResId, parent, false);
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        ListingItem item = dataList.get(position);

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

        /* Star Fav Button - WITH CONFIRMATION FOR FAV PAGE */
        if (holder.favButton != null) {
            holder.favButton.setSelected(item.isFavorite());

            holder.favButton.setOnClickListener(v -> {
                if (item.isFavorite()) {
                    // Show confirmation ONLY on fav page
                    new androidx.appcompat.app.AlertDialog.Builder(holder.itemView.getContext())
                            .setTitle("Remove from Favorites")
                            .setMessage("Are you sure?")
                            .setPositiveButton("Yes", (dialog, which) -> {
                                item.setFavorite(false);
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

        if (holder.editButton != null) {
            holder.editButton.setOnClickListener(v -> {
                Intent intent = new Intent(holder.itemView.getContext(), EditListingActivity.class);
                intent.putExtra("listing_item", item);
                holder.itemView.getContext().startActivity(intent);
            });
        }
    }

    @Override
    public int getItemCount() {
        return dataList.size();
    }
}