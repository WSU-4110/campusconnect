package com.example.campusconnect12.ui.messages;

import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.campusconnect12.ChatActivity;
import com.example.campusconnect12.R;
import java.util.ArrayList;
import java.util.List;

public class MessagesFragment extends Fragment {

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater,
                             @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_messages, container, false);

        RecyclerView recyclerView = view.findViewById(R.id.recyclerView);
        recyclerView.setLayoutManager(new LinearLayoutManager(getContext()));

        // Fake chat previews
        List<ChatPreview> chats = new ArrayList<>();
        chats.add(new ChatPreview("Jack Hoff", "You: Can we meet at some time?", "10:30 AM", R.drawable.demo_image_1, false));
        chats.add(new ChatPreview("Mike Hawk", "theres three riddles in the fiddle?", "Yesterday", R.drawable.demo_image_2, true));
        chats.add(new ChatPreview("Hugh Jass", "You: Party rock yeah", "2 days ago", R.drawable.demo_image_3, false));

        MessageAdapter adapter = new MessageAdapter(chats, chat -> {
            Intent intent = new Intent(getActivity(), ChatActivity.class);
            intent.putExtra("chat_name", chat.name);
            intent.putExtra("profile_pic", chat.profilePic);
            startActivity(intent);
        });
        recyclerView.setAdapter(adapter);

        return view;
    }

    // Chat preview data
    static class ChatPreview {
        String name;
        String lastMessage;
        String time;
        int profilePic;
        boolean unread;

        ChatPreview(String name, String lastMessage, String time, int profilePic, boolean unread) {
            this.name = name;
            this.lastMessage = lastMessage;
            this.time = time;
            this.profilePic = profilePic;
            this.unread = unread;
        }
    }

    // Adapter
    static class MessageAdapter extends RecyclerView.Adapter<MessageAdapter.ViewHolder> {
        List<ChatPreview> chats;
        OnChatClickListener listener;

        interface OnChatClickListener {
            void onChatClick(ChatPreview chat);
        }

        MessageAdapter(List<ChatPreview> chats, OnChatClickListener listener) {
            this.chats = chats;
            this.listener = listener;
        }

        static class ViewHolder extends RecyclerView.ViewHolder {
            ImageView profilePic;
            TextView name, lastMessage, time;
            View unreadIndicator;

            ViewHolder(View v) {
                super(v);
                profilePic = v.findViewById(R.id.chat_profile_pic);
                name = v.findViewById(R.id.chat_name);
                lastMessage = v.findViewById(R.id.chat_last_message);
                time = v.findViewById(R.id.chat_time);
                unreadIndicator = v.findViewById(R.id.unread_indicator);
            }
        }

        @NonNull
        @Override
        public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            View v = LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_chat_preview, parent, false);
            return new ViewHolder(v);
        }

        @Override
        public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
            ChatPreview chat = chats.get(position);
            holder.profilePic.setImageResource(chat.profilePic);
            holder.name.setText(chat.name);
            holder.lastMessage.setText(chat.lastMessage);
            holder.time.setText(chat.time);
            holder.unreadIndicator.setVisibility(chat.unread ? View.VISIBLE : View.GONE);

            holder.itemView.setOnClickListener(v -> listener.onChatClick(chat));
        }

        @Override
        public int getItemCount() {
            return chats.size();
        }
    }
}