import React, { useEffect, useState } from 'react';
import { useAuthedFetch } from '../hooks/useAuthedFetch';

export function RatingDisplay({ userId, listingId, showTitle = true }) {
  const [ratings, setRatings] = useState([]);
  const [averageRating, setAverageRating] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const authedFetch = useAuthedFetch();

  useEffect(() => {
    let cancelled = false;

    async function loadRatings() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (userId) params.set('user_id', userId);
        if (listingId) params.set('listing_id', listingId);
        
        const response = await authedFetch(`/ratings.php?${params.toString()}`);
        const data = await response.json();
        
        if (!cancelled) {
          if (data.success) {
            setRatings(data.data || []);
            setAverageRating(data.average_rating);
            setTotalCount(data.total || 0);
            setError('');
          } else {
            setError(data.error || 'Failed to load ratings');
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching ratings:', err);
          setError('Unable to load ratings');
          setLoading(false);
        }
      }
    }

    if (userId || listingId) {
      loadRatings();
    }
    
    return () => {
      cancelled = true;
    };
  }, [authedFetch, userId, listingId]);

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span
          key={i}
          style={{
            color: i <= rating ? '#ffc107' : '#e0e0e0',
            fontSize: '18px',
          }}
        >
          ★
        </span>
      );
    }
    return stars;
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <p>Loading ratings...</p>
      </div>
    );
  }

  if (error && ratings.length === 0) {
    return (
      <div style={{
        backgroundColor: '#fff3cd',
        color: '#856404',
        padding: '12px',
        borderRadius: '8px',
      }}>
        {error}
      </div>
    );
  }

  if (totalCount === 0) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
        {showTitle && <h3 style={{ marginBottom: '12px' }}>Ratings & Reviews</h3>}
        <p>No ratings yet.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px 0' }}>
      {showTitle && (
        <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '20px' }}>Ratings & Reviews</h3>
          {averageRating !== null && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#333' }}>
                {averageRating.toFixed(1)}
              </div>
              <div style={{ display: 'flex', gap: '2px' }}>
                {renderStars(Math.round(averageRating))}
              </div>
              <span style={{ fontSize: '14px', color: '#666' }}>
                ({totalCount} {totalCount === 1 ? 'review' : 'reviews'})
              </span>
            </div>
          )}
        </div>
      )}

      {averageRating !== null && !showTitle && (
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '12px', 
          marginBottom: '16px',
          padding: '12px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
        }}>
          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#333' }}>
            {averageRating.toFixed(1)}
          </div>
          <div style={{ display: 'flex', gap: '2px' }}>
            {renderStars(Math.round(averageRating))}
          </div>
          <span style={{ fontSize: '14px', color: '#666' }}>
            {totalCount} {totalCount === 1 ? 'review' : 'reviews'}
          </span>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {ratings.map((rating) => (
          <div
            key={rating.id}
            style={{
              border: '1px solid #e0e0e0',
              borderRadius: '8px',
              padding: '16px',
              backgroundColor: 'white',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
              <div>
                <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '4px' }}>
                  {rating.rater_name}
                </div>
                {rating.listing_title && (
                  <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>
                    For: {rating.listing_title}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '2px' }}>
                {renderStars(rating.rating)}
              </div>
            </div>
            {rating.review && (
              <p style={{ margin: '8px 0 0 0', color: '#333', fontSize: '14px', lineHeight: '1.5' }}>
                {rating.review}
              </p>
            )}
            <div style={{ fontSize: '12px', color: '#888', marginTop: '8px' }}>
              {new Date(rating.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

