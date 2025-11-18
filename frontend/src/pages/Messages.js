import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function Messages() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    loadConversations();
  }, [user, navigate]);

  const loadConversations = async () => {
    if (!user?.uid) return;
    
    try {
      setLoading(true);
      const response = await fetch(
        `http://localhost:8080/api/messages.php?user_id=${user.uid}`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      if (data.success) {
        setConversations(data.data || []);
      } else {
        console.error("Error loading conversations:", data.error);
      }
    } catch (error) {
      console.error("Error loading conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (listingId, otherUserId) => {
    if (!user?.uid) return;
    
    try {
      const response = await fetch(
        `http://localhost:8080/api/messages.php?listing_id=${listingId}&user_id=${user.uid}&other_user_id=${otherUserId}`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      if (data.success) {
        setMessages(data.data || []);
      } else {
        console.error("Error loading messages:", data.error);
      }
    } catch (error) {
      console.error("Error loading messages:", error);
    }
  };

  const handleSelectConversation = (conversation) => {
    setSelectedConversation(conversation);
    loadMessages(conversation.listing_id, conversation.other_user_id);
  };

  // Handle URL parameters for starting a new conversation
  useEffect(() => {
    const listingId = searchParams.get("listing_id");
    const sellerId = searchParams.get("seller_id");
    
    if (listingId && sellerId && user?.uid && conversations.length >= 0) {
      // Find existing conversation or create a new one
      const existingConv = conversations.find(
        (conv) => conv.listing_id == listingId && conv.other_user_id === sellerId
      );
      
      if (existingConv) {
        handleSelectConversation(existingConv);
        navigate("/messages", { replace: true });
      } else if (conversations.length > 0 || !loading) {
        // Create a new conversation object (will be created when first message is sent)
        // Fetch seller name
        fetch(`http://localhost:8080/api/users.php`)
          .then((res) => res.json())
          .then((data) => {
            if (data.success) {
              const seller = data.data.find((u) => u.id === sellerId);
              if (seller) {
                // Fetch listing title
                fetch(`http://localhost:8080/api/listings.php?id=${listingId}`)
                  .then((res) => res.json())
                  .then((listingData) => {
                    if (listingData.title) {
                      const newConv = {
                        listing_id: parseInt(listingId),
                        listing_title: listingData.title,
                        other_user_id: sellerId,
                        other_user_name: seller.name,
                        last_message: "",
                        last_message_time: null,
                      };
                      setSelectedConversation(newConv);
                      setMessages([]);
                      navigate("/messages", { replace: true });
                    }
                  });
              }
            }
          });
      }
    }
  }, [searchParams, conversations, user, navigate, loading]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation || !user?.uid) return;

    try {
      setSending(true);
      const response = await fetch("http://localhost:8080/api/messages.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          listing_id: selectedConversation.listing_id,
          sender_id: user.uid,
          receiver_id: selectedConversation.other_user_id,
          message: newMessage.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setNewMessage("");
        // Reload messages and conversations
        loadMessages(selectedConversation.listing_id, selectedConversation.other_user_id);
        loadConversations();
      } else {
        alert("Error sending message: " + (data.error || "Unknown error"));
      }
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Error sending message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={loadingStyle}>Loading conversations...</div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <h1 style={titleStyle}>Messages</h1>
      
      <div style={messagesContainerStyle}>
        {/* Conversations List */}
        <div style={conversationsListStyle}>
          <h2 style={sectionTitleStyle}>Conversations</h2>
          {conversations.length === 0 ? (
            <div style={emptyStateStyle}>
              <p>No conversations yet.</p>
              <p style={{ fontSize: "0.9rem", color: "#666", marginTop: "8px" }}>
                Start a conversation from a listing page.
              </p>
            </div>
          ) : (
            <div style={conversationsListContentStyle}>
              {conversations.map((conv, index) => (
                <div
                  key={`${conv.listing_id}-${conv.other_user_id || 'unknown'}-${index}`}
                  onClick={() => handleSelectConversation(conv)}
                  style={{
                    ...conversationItemStyle,
                    backgroundColor:
                      selectedConversation?.listing_id === conv.listing_id &&
                      selectedConversation?.other_user_id === conv.other_user_id
                        ? "#f0f9ff"
                        : "#fff",
                    borderLeft:
                      selectedConversation?.listing_id === conv.listing_id &&
                      selectedConversation?.other_user_id === conv.other_user_id
                        ? "4px solid #3b82f6"
                        : "4px solid transparent",
                  }}
                >
                  <div style={conversationHeaderStyle}>
                    <h3 style={conversationUserNameStyle}>{conv.other_user_name || 'Unknown User'}</h3>
                    <span style={conversationTimeStyle}>
                      {formatTime(conv.last_message_time)}
                    </span>
                  </div>
                  <p style={conversationListingStyle}>{conv.listing_title || 'Untitled Listing'}</p>
                  <p style={conversationPreviewStyle}>
                    {conv.last_message || "No messages yet"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Messages View */}
        <div style={messagesViewStyle}>
          {selectedConversation ? (
            <>
              <div style={messagesHeaderStyle}>
                <div>
                  <h2 style={messagesTitleStyle}>{selectedConversation.other_user_name}</h2>
                  <p style={messagesSubtitleStyle}>
                    About: {selectedConversation.listing_title}
                  </p>
                </div>
                <button
                  onClick={() => navigate(`/listing/${selectedConversation.listing_id}`)}
                  style={viewListingButtonStyle}
                >
                  View Listing
                </button>
              </div>

              <div style={messagesListStyle}>
                {messages.length === 0 ? (
                  <div style={emptyMessagesStyle}>
                    No messages yet. Start the conversation!
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      style={{
                        ...messageBubbleStyle,
                        alignSelf: msg.sender_id === user?.uid ? "flex-end" : "flex-start",
                        backgroundColor:
                          msg.sender_id === user?.uid ? "#3b82f6" : "#e5e7eb",
                        color: msg.sender_id === user?.uid ? "#fff" : "#111827",
                      }}
                    >
                      <p style={messageTextStyle}>{msg.message}</p>
                      <span style={messageTimeStyle}>
                        {formatTime(msg.created_at)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSendMessage} style={messageFormStyle}>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  maxLength={600}
                  placeholder="Type a message..."
                  style={messageInputStyle}
                  disabled={sending}
                />
                <button
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                  style={{
                    ...sendButtonStyle,
                    opacity: sending || !newMessage.trim() ? 0.5 : 1,
                    cursor: sending || !newMessage.trim() ? "not-allowed" : "pointer",
                  }}
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </form>
            </>
          ) : (
            <div style={noSelectionStyle}>
              <p>Select a conversation to view messages</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const containerStyle = {
  maxWidth: 1400,
  margin: "40px auto",
  padding: "0 20px",
};

const titleStyle = {
  fontSize: "2rem",
  fontWeight: "700",
  marginBottom: "24px",
  color: "#1a202c",
};

const messagesContainerStyle = {
  display: "flex",
  gap: "20px",
  height: "calc(100vh - 200px)",
  minHeight: 600,
};

const conversationsListStyle = {
  width: "350px",
  backgroundColor: "#fff",
  borderRadius: "12px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
};

const sectionTitleStyle = {
  padding: "20px",
  margin: 0,
  fontSize: "1.25rem",
  fontWeight: "600",
  borderBottom: "1px solid #e5e7eb",
  color: "#1a202c",
};

const conversationsListContentStyle = {
  flex: 1,
  overflowY: "auto",
};

const conversationItemStyle = {
  padding: "16px 20px",
  borderBottom: "1px solid #f3f4f6",
  cursor: "pointer",
  transition: "background-color 0.2s",
};

const conversationHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "4px",
};

const conversationUserNameStyle = {
  margin: 0,
  fontSize: "1rem",
  fontWeight: "600",
  color: "#1a202c",
};

const conversationTimeStyle = {
  fontSize: "0.75rem",
  color: "#6b7280",
};

const conversationListingStyle = {
  margin: "4px 0",
  fontSize: "0.85rem",
  color: "#3b82f6",
  fontWeight: "500",
};

const conversationPreviewStyle = {
  margin: "4px 0 0 0",
  fontSize: "0.875rem",
  color: "#6b7280",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const messagesViewStyle = {
  flex: 1,
  backgroundColor: "#fff",
  borderRadius: "12px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
};

const messagesHeaderStyle = {
  padding: "20px",
  borderBottom: "1px solid #e5e7eb",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const messagesTitleStyle = {
  margin: 0,
  fontSize: "1.25rem",
  fontWeight: "600",
  color: "#1a202c",
};

const messagesSubtitleStyle = {
  margin: "4px 0 0 0",
  fontSize: "0.875rem",
  color: "#6b7280",
};

const viewListingButtonStyle = {
  padding: "8px 16px",
  backgroundColor: "#3b82f6",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
  fontWeight: "500",
  fontSize: "0.875rem",
};

const messagesListStyle = {
  flex: 1,
  padding: "20px",
  overflowY: "auto",
  display: "flex",
  flexDirection: "column",
  gap: "12px",
};

const messageBubbleStyle = {
  maxWidth: "70%",
  padding: "12px 16px",
  borderRadius: "12px",
  display: "flex",
  flexDirection: "column",
  gap: "4px",
};

const messageTextStyle = {
  margin: 0,
  fontSize: "0.9375rem",
  lineHeight: 1.5,
};

const messageTimeStyle = {
  fontSize: "0.75rem",
  opacity: 0.7,
  alignSelf: "flex-end",
};

const messageFormStyle = {
  padding: "20px",
  borderTop: "1px solid #e5e7eb",
  display: "flex",
  gap: "12px",
};

const messageInputStyle = {
  flex: 1,
  padding: "12px 16px",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  fontSize: "0.9375rem",
  outline: "none",
};

const sendButtonStyle = {
  padding: "12px 24px",
  backgroundColor: "#3b82f6",
  color: "#fff",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "600",
  fontSize: "0.9375rem",
};

const emptyStateStyle = {
  padding: "40px 20px",
  textAlign: "center",
  color: "#6b7280",
};

const emptyMessagesStyle = {
  padding: "40px 20px",
  textAlign: "center",
  color: "#6b7280",
  fontSize: "0.9375rem",
};

const noSelectionStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  height: "100%",
  color: "#6b7280",
  fontSize: "1rem",
};

const loadingStyle = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  height: "400px",
  fontSize: "1.1rem",
  color: "#6b7280",
};

