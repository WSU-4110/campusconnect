import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuthedFetch } from '../hooks/useAuthedFetch';
import { RatingDisplay } from './RatingDisplay';

export function UserProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const authedFetch = useAuthedFetch();
  const [profile, setProfile] = useState(null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [listingsLoading, setListingsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        setLoading(true);
        // Public profile endpoint doesn't require auth
        const response = await fetch(`${process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/api'}/user_profile.php?user_id=${userId}`);
        const data = await response.json();
        
        if (!cancelled) {
          if (data.success) {
            setProfile(data.data);
            setError('');
          } else {
            setError(data.error || 'Failed to load profile');
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching profile:', err);
          setError('Unable to load profile');
          setLoading(false);
        }
      }
    }

    loadProfile();
    
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    let cancelled = false;

    async function loadListings() {
      try {
        setListingsLoading(true);
        const response = await fetch(`${process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/api'}/listings.php`);
        const data = await response.json();
        
        if (!cancelled) {
          if (response.ok && data.success && Array.isArray(data.data)) {
            // Filter listings by this user (client-side filtering - not ideal but works for MVP)
            const userListings = data.data.filter(listing => listing.user_id == userId);
            setListings(userListings);
          } else {
            console.error('Failed to load listings:', data.error || 'Unknown error');
            setListings([]);
          }
          setListingsLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching listings:', err);
          setListings([]);
          setListingsLoading(false);
        }
      }
    }

    loadListings();
    
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <p>Loading profile...</p>
      </div>
    );
  }

  if (error && !profile) {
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
          onClick={() => navigate('/')}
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
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="mobile-padding" style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <button
          onClick={() => navigate('/')}
          className="touch-target"
          style={{
            background: 'none',
            border: 'none',
            fontSize: '24px',
            cursor: 'pointer',
            color: '#666',
            marginBottom: '10px',
          }}
        >
          ←
        </button>
      </div>

      {/* Profile Header */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '32px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        marginBottom: '24px',
      }}>
        <div className="mobile-profile-header" style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '24px' }}>
          <div style={{
            width: '100px',
            height: '100px',
            borderRadius: '50%',
            backgroundColor: '#007bff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '40px',
            fontWeight: 'bold',
          }}>
            {profile?.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '28px', color: '#333' }}>
              {profile?.name}
            </h1>
            {profile?.verified && (
              <div style={{
                display: 'inline-block',
                marginTop: '8px',
                padding: '4px 12px',
                borderRadius: '999px',
                backgroundColor: '#d1ecf1',
                color: '#0c5460',
                fontSize: '14px',
                fontWeight: '600',
              }}>
                ✓ Verified
              </div>
            )}
            <p style={{ margin: '8px 0 0 0', fontSize: '16px', color: '#666' }}>
              Member since {profile?.member_since}
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="mobile-profile-stats" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '16px',
          paddingTop: '24px',
          borderTop: '1px solid #e0e0e0',
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#007bff' }}>
              {profile?.stats?.total_listings || 0}
            </div>
            <div style={{ fontSize: '14px', color: '#666', marginTop: '4px' }}>
              Total Listings
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#28a745' }}>
              {profile?.stats?.active_listings || 0}
            </div>
            <div style={{ fontSize: '14px', color: '#666', marginTop: '4px' }}>
              Active Now
            </div>
          </div>
          {profile?.stats?.total_ratings > 0 && (
            <>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#ffc107' }}>
                  {profile?.stats?.average_rating?.toFixed(1)}
                </div>
                <div style={{ fontSize: '14px', color: '#666', marginTop: '4px' }}>
                  ⭐ Average Rating
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#17a2b8' }}>
                  {profile?.stats?.total_ratings}
                </div>
                <div style={{ fontSize: '14px', color: '#666', marginTop: '4px' }}>
                  Reviews
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Ratings & Reviews */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '32px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        marginBottom: '24px',
      }}>
        <RatingDisplay userId={userId} />
      </div>

      {/* User's Listings */}
      <div>
        <h2 style={{ marginBottom: '16px', fontSize: '24px', color: '#333' }}>
          {listingsLoading ? 'Loading...' : `${profile?.name}'s Listings`}
        </h2>
        
        {listings.length === 0 && !listingsLoading ? (
          <div style={{
            textAlign: 'center',
            padding: '40px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
          }}>
            <p style={{ fontSize: '16px', color: '#666' }}>No listings yet.</p>
          </div>
        ) : (
          <div className="mobile-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
            gap: '20px',
          }}>
            {listings.slice(0, 12).map((listing) => (
              <Link
                key={listing.id}
                to={`/listing/${listing.id}`}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '10px',
                  padding: '15px',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                  backgroundColor: 'white',
                  textDecoration: 'none',
                  color: 'inherit',
                  transition: 'transform 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                {listing.images && listing.images.length > 0 && (
                  <div
                    style={{
                      marginBottom: '10px',
                      height: '160px',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      backgroundColor: '#f1f5f9',
                    }}
                  >
                    <img
                      src={listing.images[0]}
                      alt={listing.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                )}
                {listing.category_name && (
                  <span
                    style={{
                      display: 'inline-block',
                      marginBottom: '8px',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      backgroundColor: '#e0f2fe',
                      color: '#0369a1',
                      fontSize: '12px',
                      fontWeight: '600',
                    }}
                  >
                    {listing.category_name}
                  </span>
                )}
                <h3 style={{ margin: '0 0 10px 0', fontSize: '16px' }}>{listing.title}</h3>
                <p style={{ fontWeight: 'bold', color: '#28a745', margin: 0 }}>
                  {parseFloat(listing.price) === 0 ? 'Free' : `$${listing.price}`}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

