import React, { useState } from 'react';
import { useAuthedFetch } from '../hooks/useAuthedFetch';

export function RatingModal({ listingId, rateeId, listingTitle, onClose, onSuccess }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const authedFetch = useAuthedFetch();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (rating === 0) {
      setError('Please select a rating');
      return;
    }
    
    setSubmitting(true);
    setError('');
    
    try {
      const response = await authedFetch('/ratings.php', {
        method: 'POST',
        body: JSON.stringify({
          listing_id: parseInt(listingId),
          ratee_id: parseInt(rateeId),
          rating: rating,
          review: review.trim(),
        }),
      }, true);
      
      const data = await response.json();
      
      if (data.success) {
        if (onSuccess) onSuccess();
        if (onClose) onClose();
      } else {
        setError(data.error || 'Failed to submit rating');
      }
    } catch (err) {
      console.error('Error submitting rating:', err);
      setError('Unable to submit rating');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = () => {
    const stars = [];
    const displayRating = hoverRating || rating;
    
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <button
          key={i}
          type="button"
          onClick={() => setRating(i)}
          onMouseEnter={() => setHoverRating(i)}
          onMouseLeave={() => setHoverRating(0)}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '4px',
            fontSize: '36px',
            color: i <= displayRating ? '#ffc107' : '#e0e0e0',
            transition: 'color 0.2s ease',
          }}
          disabled={submitting}
        >
          ★
        </button>
      );
    }
    return stars;
  };

  const getRatingText = () => {
    if (!rating && !hoverRating) return 'Select a rating';
    const current = hoverRating || rating;
    const texts = {
      1: 'Poor',
      2: 'Fair',
      3: 'Good',
      4: 'Very Good',
      5: 'Excellent'
    };
    return texts[current];
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="mobile-modal"
        style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          padding: '32px',
          maxWidth: '500px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: 'clamp(20px, 4vw, 24px)', color: '#333' }}>Rate This Seller</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="touch-target"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: submitting ? 'not-allowed' : 'pointer',
              color: '#666',
              padding: '4px',
            }}
          >
            ×
          </button>
        </div>

        {listingTitle && (
          <p style={{ margin: '0 0 24px 0', color: '#666', fontSize: '14px' }}>
            For: <strong>{listingTitle}</strong>
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '12px', fontWeight: 'bold', color: '#333' }}>
              Rating *
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '4px' }}>
                {renderStars()}
              </div>
              <span style={{ fontSize: '16px', color: '#666', fontWeight: '500' }}>
                {getRatingText()}
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#333' }}>
              Review (Optional)
            </label>
            <textarea
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Share your experience with this seller..."
              rows="5"
              maxLength={2000}
              disabled={submitting}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '8px',
                fontSize: '14px',
                resize: 'vertical',
                fontFamily: 'inherit',
              }}
            />
            <div style={{ fontSize: '12px', color: '#666', marginTop: '4px', textAlign: 'right' }}>
              {review.length}/2000
            </div>
          </div>

          {error && (
            <div style={{
              backgroundColor: '#f8d7da',
              color: '#721c24',
              padding: '12px',
              borderRadius: '8px',
              marginBottom: '20px',
            }}>
              {error}
            </div>
          )}

          <div className="mobile-form-buttons" style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: '12px 24px',
                border: '1px solid #ddd',
                borderRadius: '8px',
                backgroundColor: 'white',
                color: '#333',
                fontWeight: 'bold',
                cursor: submitting ? 'not-allowed' : 'pointer',
                minHeight: '44px',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || rating === 0}
              style={{
                padding: '12px 24px',
                border: 'none',
                borderRadius: '8px',
                backgroundColor: submitting || rating === 0 ? '#ccc' : '#28a745',
                color: 'white',
                fontWeight: 'bold',
                cursor: submitting || rating === 0 ? 'not-allowed' : 'pointer',
                minHeight: '44px',
              }}
            >
              {submitting ? 'Submitting...' : 'Submit Rating'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

