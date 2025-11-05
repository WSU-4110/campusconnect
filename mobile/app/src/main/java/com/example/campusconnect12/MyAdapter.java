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
        ImageButton buttonFavorite;

        public ViewHolder(@NonNull View itemView) {
            super(itemView);
            imageViewItem = itemView.findViewById(R.id.imageViewItem);
            textViewTitle = itemView.findViewById(R.id.textViewTitle);
            textViewPrice = itemView.findViewById(R.id.textViewPrice);
            textViewDescription = itemView.findViewById(R.id.textViewDescription);
            buttonFavorite = itemView.findViewById(R.id.buttonFavorite);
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
        holder.buttonFavorite.setSelected(item.isFavorite());
        holder.buttonFavorite.setOnClickListener(v -> {
            boolean newState = !item.isFavorite();
            item.setFavorite(newState);
            holder.buttonFavorite.setSelected(newState);
        });
    }

    @Override
    public int getItemCount() {
        return dataList.size();
    }
}