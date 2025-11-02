import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthedFetch } from '../hooks/useAuthedFetch';

export function ConversationList() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const authedFetch = useAuthedFetch();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function loadConversations() {
      try {
        const response = await authedFetch('/conversations.php');
        const data = await response.json();
        
        if (!cancelled) {
          if (data.success) {
            setConversations(data.data || []);
            setError('');
          } else {
            setError(data.error || 'Failed to load conversations');
            setConversations([]);
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching conversations:', err);
          setError('Unable to load conversations');
          setConversations([]);
          setLoading(false);
        }
      }
    }

    loadConversations();
    
    // Refresh conversations every 10 seconds
    const interval = setInterval(loadConversations, 10000);
    
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [authedFetch]);

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <p>Loading conversations...</p>
      </div>
    );
  }

  return (
    <div className="mobile-padding mobile-message-list" style={{ padding: '20px', fontFamily: 'Arial' }}>
      <div className="mobile-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(20px, 4vw, 28px)' }}>Messages</h1>
        <Link
          to="/"
          style={{
            backgroundColor: '#6c757d',
            color: 'white',
            padding: '12px 24px',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: 'bold',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          ← Back to Listings
        </Link>
      </div>

      {error && (
        <div
          style={{
            backgroundColor: '#f8d7da',
            color: '#721c24',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          {error}
        </div>
      )}

      {conversations.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ fontSize: '18px', color: '#666' }}>No conversations yet.</p>
          <p style={{ fontSize: '14px', color: '#888', marginTop: '10px' }}>
            Start a conversation by messaging a seller on any listing!
          </p>
          <Link
            to="/"
            style={{
              display: 'inline-block',
              marginTop: '20px',
              backgroundColor: '#007bff',
              color: 'white',
              padding: '12px 24px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: 'bold',
            }}
          >
            Browse Listings
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {conversations.map((conv) => (
            <div
              key={conv.conversation_id}
              onClick={() => navigate(`/messages/${conv.listing_id}/${conv.other_user.id}`)}
              className="mobile-message-item"
              style={{
                border: '1px solid #ddd',
                borderRadius: '10px',
                padding: '16px',
                backgroundColor: 'white',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                cursor: 'pointer',
                display: 'flex',
                gap: '16px',
                transition: 'all 0.2s ease',
                minHeight: '44px',
              }}
              onMouseEnter={(e) => {
                if (window.matchMedia('(hover: hover)').matches) {
                  e.currentTarget.style.backgroundColor = '#f8f9fa';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }
              }}
              onMouseLeave={(e) => {
                if (window.matchMedia('(hover: hover)').matches) {
                  e.currentTarget.style.backgroundColor = 'white';
                  e.currentTarget.style.transform = 'translateY(0)';
                }
              }}
            >
              {conv.listing_image && (
                <img
                  src={conv.listing_image}
                  alt={conv.listing_title}
                  style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '8px',
                    objectFit: 'cover',
                    backgroundColor: '#f1f5f9',
                  }}
                />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '4px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', color: '#333' }}>
                    {conv.other_user.name}
                  </h3>
                  <span style={{ fontSize: '12px', color: '#888', whiteSpace: 'nowrap' }}>
                    {formatTime(conv.last_message_time)}
                  </span>
                </div>
                <p style={{ margin: '4px 0', fontSize: '14px', color: '#666' }}>
                  {conv.listing_title}
                </p>
                <p
                  style={{
                    margin: '4px 0 0 0',
                    fontSize: '14px',
                    color: '#333',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {conv.last_message}
                </p>
              </div>
              {conv.unread_count > 0 && (
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: '#007bff',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                  }}
                >
                  {conv.unread_count > 9 ? '9+' : conv.unread_count}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

