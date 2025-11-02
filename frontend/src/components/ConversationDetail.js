import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuthedFetch } from '../hooks/useAuthedFetch';

export function ConversationDetail() {
  const { listingId, otherUserId } = useParams();
  const navigate = useNavigate();
  const authedFetch = useAuthedFetch();
  const messagesEndRef = useRef(null);
  
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState('');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    let cancelled = false;

    async function loadConversation() {
      try {
        const response = await authedFetch(`/conversation_detail.php?listing_id=${listingId}&other_user_id=${otherUserId}`);
        const data = await response.json();
        
        if (!cancelled) {
          if (data.success) {
            setConversation(data.data);
            setMessages(data.data.messages || []);
            setError('');
          } else {
            // If conversation doesn't exist yet, that's okay - user can start it
            // Just load basic info for the header
            setConversation({
              listing: { id: listingId, title: 'Loading...' },
              other_user: { id: otherUserId, name: 'Loading...' }
            });
            setMessages([]);
            setError('');
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching conversation:', err);
          // Don't show error - let user start conversation
          setConversation({
            listing: { id: listingId, title: 'Loading...' },
            other_user: { id: otherUserId, name: 'Loading...' }
          });
          setMessages([]);
          setLoading(false);
        }
      }
    }

    loadConversation();
    
    return () => {
      cancelled = true;
    };
  }, [authedFetch, listingId, otherUserId]);

  // Poll for new messages every 5 seconds if we have messages
  useEffect(() => {
    if (messages.length === 0 || loading) return;
    
    const interval = setInterval(async () => {
      try {
        const response = await authedFetch(`/conversation_detail.php?listing_id=${listingId}&other_user_id=${otherUserId}`);
        const data = await response.json();
        if (data.success) {
          setMessages(data.data.messages || []);
        }
      } catch (err) {
        // Silently fail on polling errors
      }
    }, 5000);
    
    return () => clearInterval(interval);
  }, [authedFetch, listingId, otherUserId, messages.length, loading]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim() || sending) return;
    
    setSending(true);
    setError('');
    
    try {
      const response = await authedFetch('/send_message.php', {
        method: 'POST',
        body: JSON.stringify({
          listing_id: parseInt(listingId),
          receiver_id: parseInt(otherUserId),
          message: newMessage.trim(),
        }),
      }, true);
      
      const data = await response.json();
      
      if (data.success) {
        // Optimistically add message to local state
        const optimisticMessage = {
          id: data.message_id,
          listing_id: parseInt(listingId),
          sender_id: null, // Will be filled by server
          receiver_id: parseInt(otherUserId),
          message: newMessage.trim(),
          created_at: new Date().toISOString(),
          sender_name: 'You',
          receiver_name: conversation?.other_user?.name || 'Unknown',
        };
        
        setMessages(prev => [...prev, optimisticMessage]);
        setNewMessage('');
        
        // Reload conversation to get proper data
        const reloadResponse = await authedFetch(`/conversation_detail.php?listing_id=${listingId}&other_user_id=${otherUserId}`);
        const reloadData = await reloadResponse.json();
        if (reloadData.success) {
          setMessages(reloadData.data.messages || []);
        }
      } else {
        setError(data.error || 'Failed to send message');
      }
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Unable to send message');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    
    // If less than 1 minute, show "Just now"
    if (diffMins < 1) return 'Just now';
    
    // If today, show time
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }
    
    // If this year, show date without year
    if (date.getFullYear() === now.getFullYear()) {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    
    // Otherwise show full date
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <p>Loading conversation...</p>
      </div>
    );
  }

  if (error && !conversation) {
    return (
      <div style={{ padding: '20px' }}>
        <div style={{
          backgroundColor: '#f8d7da',
          color: '#721c24',
          padding: '12px',
          borderRadius: '8px',
          marginBottom: '20px',
        }}>
          {error}
        </div>
        <button
          onClick={() => navigate('/messages')}
          style={{
            backgroundColor: '#007bff',
            color: 'white',
            padding: '12px 24px',
            border: 'none',
            borderRadius: '8px',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          Back to Messages
        </button>
      </div>
    );
  }

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100vh',
      fontFamily: 'Arial',
    }}>
      {/* Header */}
      <div className="mobile-conversation-header" style={{
        borderBottom: '1px solid #ddd',
        padding: '16px 20px',
        backgroundColor: 'white',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
      }}>
        <button
          onClick={() => navigate('/messages')}
          className="touch-target"
          style={{
            background: 'none',
            border: 'none',
            fontSize: '24px',
            cursor: 'pointer',
            color: '#666',
          }}
        >
          ←
        </button>
        {conversation?.listing?.image_url && (
          <img
            src={conversation.listing.image_url}
            alt={conversation.listing.title}
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              objectFit: 'cover',
              backgroundColor: '#f1f5f9',
            }}
          />
        )}
        <div style={{ flex: 1 }}>
          <Link 
            to={`/profile/${conversation?.other_user?.id || otherUserId}`}
            style={{ 
              textDecoration: 'none', 
              color: '#333',
              cursor: 'pointer'
            }}
          >
            <h2 style={{ margin: 0, fontSize: '16px', color: '#333', cursor: 'pointer' }}>
              {conversation?.other_user?.name || 'Unknown'}
            </h2>
          </Link>
          <p style={{ margin: 0, fontSize: '12px', color: '#888' }}>
            {conversation?.listing?.title || 'Listing'}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '20px',
        backgroundColor: '#f8f9fa',
      }}>
        {error && (
          <div style={{
            backgroundColor: '#fff3cd',
            color: '#856404',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '16px',
          }}>
            {error}
          </div>
        )}
        
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {messages.map((message, index) => {
              const isMine = message.sender_id !== parseInt(otherUserId);
              const prevMessage = index > 0 ? messages[index - 1] : null;
              const showAvatar = !prevMessage || prevMessage.sender_id !== message.sender_id;
              
              return (
                <div
                  key={message.id}
                  style={{
                    display: 'flex',
                    justifyContent: isMine ? 'flex-end' : 'flex-start',
                    alignItems: 'flex-end',
                    gap: '8px',
                  }}
                >
                  {!isMine && (
                    <div
                      style={{
                        width: showAvatar ? '32px' : '0',
                        height: showAvatar ? '32px' : '0',
                        borderRadius: '50%',
                        backgroundColor: '#007bff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontSize: '14px',
                        fontWeight: 'bold',
                        flexShrink: 0,
                      }}
                    >
                      {showAvatar ? (conversation?.other_user?.name?.[0] || '?').toUpperCase() : ''}
                    </div>
                  )}
                  
                  <div
                    className="mobile-message-bubble"
                    style={{
                    maxWidth: '70%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isMine ? 'flex-end' : 'flex-start',
                  }}>
                    {showAvatar && (
                      <span style={{
                        fontSize: '12px',
                        color: '#888',
                        marginBottom: '4px',
                      }}>
                        {isMine ? 'You' : (conversation?.other_user?.name || 'Unknown')}
                      </span>
                    )}
                    <div
                      style={{
                        backgroundColor: isMine ? '#007bff' : 'white',
                        color: isMine ? 'white' : '#333',
                        padding: '12px 16px',
                        borderRadius: '16px',
                        fontSize: '14px',
                        wordWrap: 'break-word',
                        border: isMine ? 'none' : '1px solid #e0e0e0',
                      }}
                    >
                      {message.message}
                    </div>
                    <span style={{
                      fontSize: '11px',
                      color: '#888',
                      marginTop: '4px',
                    }}>
                      {formatTime(message.created_at)}
                    </span>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div style={{
        borderTop: '1px solid #ddd',
        padding: '16px 20px',
        backgroundColor: 'white',
      }}>
        <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '12px' }}>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            disabled={sending}
            style={{
              flex: 1,
              padding: '12px 16px',
              border: '1px solid #ddd',
              borderRadius: '24px',
              fontSize: '14px',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={sending || !newMessage.trim()}
            style={{
              backgroundColor: sending ? '#ccc' : '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '24px',
              padding: '12px 24px',
              fontWeight: 'bold',
              cursor: sending ? 'not-allowed' : 'pointer',
              minHeight: '44px',
              minWidth: '80px',
            }}
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}

