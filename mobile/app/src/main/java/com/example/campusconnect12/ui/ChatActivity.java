package com.example.campusconnect12;

import android.os.Bundle;
import android.widget.EditText;
import android.widget.ImageButton;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import java.util.ArrayList;
import java.util.List;

public class ChatActivity extends AppCompatActivity {

    private RecyclerView recyclerView;
    private ChatAdapter adapter;
    private List<ChatMessage> messages = new ArrayList<>();
    private EditText messageInput;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_chat);

        String chatName = getIntent().getStringExtra("chat_name");
        int profilePic = getIntent().getIntExtra("profile_pic", R.drawable.demo_image_0);

        if (getSupportActionBar() != null) {
            getSupportActionBar().setDisplayHomeAsUpEnabled(true);
            getSupportActionBar().setTitle(chatName);
        }

        recyclerView = findViewById(R.id.chat_recycler);
        messageInput = findViewById(R.id.message_input);
        ImageButton sendButton = findViewById(R.id.send_button);

        recyclerView.setLayoutManager(new LinearLayoutManager(this));

        // Load fake messages
        loadMessages();

        adapter = new ChatAdapter(messages);
        recyclerView.setAdapter(adapter);

        sendButton.setOnClickListener(v -> {
            String text = messageInput.getText().toString().trim();
            if (!text.isEmpty()) {
                messages.add(new ChatMessage(text, true, "Just now"));
                adapter.notifyItemInserted(messages.size() - 1);
                recyclerView.scrollToPosition(messages.size() - 1);
                messageInput.setText("");
                // TODO: Send to backend
            }
        });
    }

    private void loadMessages() {
        messages.add(new ChatMessage("Hi! Is this still available?", false, "10:00 AM"));
        messages.add(new ChatMessage("Yes it is!", true, "10:05 AM"));
        messages.add(new ChatMessage("Can we meet today?", false, "10:10 AM"));
        messages.add(new ChatMessage("Sure, how about 3pm?", true, "10:15 AM"));
    }

    @Override
    public boolean onSupportNavigateUp() {
        finish();
        return true;
    }

    // Message data class
    static class ChatMessage {
        String text;
        boolean isMe;
        String time;

        ChatMessage(String text, boolean isMe, String time) {
            this.text = text;
            this.isMe = isMe;
            this.time = time;
        }
    }

    // Adapter
    static class ChatAdapter extends RecyclerView.Adapter<ChatAdapter.ViewHolder> {
        List<ChatMessage> messages;

        ChatAdapter(List<ChatMessage> messages) {
            this.messages = messages;
        }

        static class ViewHolder extends RecyclerView.ViewHolder {
            TextView messageText, timeText;

            ViewHolder(android.view.View v) {
                super(v);
                messageText = v.findViewById(R.id.message_text);
                timeText = v.findViewById(R.id.message_time);
            }
        }

        @Override
        public int getItemViewType(int position) {
            return messages.get(position).isMe ? 1 : 0;
        }

        @Override
        public ViewHolder onCreateViewHolder(android.view.ViewGroup parent, int viewType) {
            int layout = viewType == 1 ? R.layout.item_message_sent : R.layout.item_message_received;
            android.view.View v = android.view.LayoutInflater.from(parent.getContext())
                    .inflate(layout, parent, false);
            return new ViewHolder(v);
        }

        @Override
        public void onBindViewHolder(ViewHolder holder, int position) {
            ChatMessage msg = messages.get(position);
            holder.messageText.setText(msg.text);
            holder.timeText.setText(msg.time);
        }

        @Override
        public int getItemCount() {
            return messages.size();
        }
    }
}