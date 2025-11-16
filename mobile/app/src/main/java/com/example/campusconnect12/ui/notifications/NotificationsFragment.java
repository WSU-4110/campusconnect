package com.example.campusconnect12.ui.notifications;

import android.content.Context;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import com.example.campusconnect12.R;
import java.util.ArrayList;
import java.util.List;

public class NotificationsFragment extends Fragment {

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater,
                             @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_notifications, container, false);

        RecyclerView recyclerView = view.findViewById(R.id.recyclerView);
        recyclerView.setLayoutManager(new LinearLayoutManager(getContext()));

        // Fake notifications
        List<NotificationItem> notifications = new ArrayList<>();
        notifications.add(new NotificationItem("These are also not connect to anything", "2 hours ago", true));
        notifications.add(new NotificationItem("But yeah heres some more text", "5 hours ago", true));
        notifications.add(new NotificationItem("Even more text! Wow! Someone liked your post!", "1 day ago", false));

        NotificationAdapter adapter = new NotificationAdapter(notifications);
        recyclerView.setAdapter(adapter);

        return view;
    }

    // Simple notification item class
    static class NotificationItem {
        String message;
        String time;
        boolean unread;

        NotificationItem(String message, String time, boolean unread) {
            this.message = message;
            this.time = time;
            this.unread = unread;
        }
    }

    // Simple adapter
    static class NotificationAdapter extends RecyclerView.Adapter<NotificationAdapter.ViewHolder> {
        List<NotificationItem> items;

        NotificationAdapter(List<NotificationItem> items) {
            this.items = items;
        }

        static class ViewHolder extends RecyclerView.ViewHolder {
            TextView message, time;

            ViewHolder(View v) {
                super(v);
                message = v.findViewById(R.id.notification_message);
                time = v.findViewById(R.id.notification_time);
            }
        }

        @NonNull
        @Override
        public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            View v = LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_notification, parent, false);
            return new ViewHolder(v);
        }

        @Override
        public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
            NotificationItem item = items.get(position);
            holder.message.setText(item.message);
            holder.time.setText(item.time);

            // Highlight if unread
            if (item.unread) {
                holder.itemView.setBackgroundColor(0xFFE3F2FD);
                holder.message.setTypeface(null, android.graphics.Typeface.BOLD);
            } else {
                holder.itemView.setBackgroundColor(0xFFFFFFFF);
                holder.message.setTypeface(null, android.graphics.Typeface.NORMAL);
            }

            // Click to mark as read and redirect
            holder.itemView.setOnClickListener(v -> {
                item.unread = false;
                notifyItemChanged(position);

                // Redirect based on notification type
                Context context = holder.itemView.getContext();
                if (item.message.contains("message")) {
                    // Go to messages
                    // Can't navigate to fragment from here easily, just show toast
                    Toast.makeText(context, "Opening messages...", Toast.LENGTH_SHORT).show();
                } else if (item.message.contains("listing")) {
                    // Go to profile or listing detail
                    Toast.makeText(context, "Opening listing...", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @Override
        public int getItemCount() {
            return items.size();
        }
    }
}