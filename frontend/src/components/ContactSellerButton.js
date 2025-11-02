import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthedFetch } from '../hooks/useAuthedFetch';

export function ContactSellerButton({ listingId, sellerId }) {
  const navigate = useNavigate();
  const authedFetch = useAuthedFetch();
  const [sending, setSending] = useState(false);

  const handleClick = async () => {
    // Navigate directly to the conversation
    // The backend will create the conversation on first message
    navigate(`/messages/${listingId}/${sellerId}`);
  };

  return (
    <button
      onClick={handleClick}
      disabled={sending}
      style={{
        backgroundColor: '#007bff',
        color: 'white',
        border: 'none',
        borderRadius: '8px',
        padding: '12px 24px',
        fontSize: '16px',
        fontWeight: 'bold',
        cursor: sending ? 'not-allowed' : 'pointer',
        width: '100%',
        transition: 'background-color 0.2s ease',
      }}
      onMouseEnter={(e) => {
        if (!sending) {
          e.target.style.backgroundColor = '#0056b3';
        }
      }}
      onMouseLeave={(e) => {
        if (!sending) {
          e.target.style.backgroundColor = '#007bff';
        }
      }}
    >
      {sending ? 'Opening...' : '💬 Message Seller'}
    </button>
  );
}

