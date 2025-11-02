import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { clearListingsCache } from '../utils/listingHelpers';

export function LogoutButton() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    try {
      setSigningOut(true);
      await signOut();
      clearListingsCache();
      navigate('/login', { replace: true });
    } catch (err) {
      console.error('Error signing out', err);
      setSigningOut(false);
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={signingOut}
      style={{
        backgroundColor: '#6c757d',
        color: 'white',
        padding: '12px 24px',
        borderRadius: '8px',
        border: 'none',
        fontWeight: 'bold',
        fontSize: '16px',
        cursor: signingOut ? 'not-allowed' : 'pointer',
      }}
    >
      {signingOut ? 'Signing out…' : 'Logout'}
    </button>
  );
}




