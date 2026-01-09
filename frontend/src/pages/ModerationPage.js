import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';

function ModerationPage() {
  const { API_URL, user, logout } = useContext(AuthContext);
  const [pendingListings, setPendingListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState(null);

  useEffect(() => {
    if (!user?.is_moderator) {
      window.location.href = '/dashboard';
      return;
    }
    fetchPendingListings();
  }, []);

  const fetchPendingListings = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_URL}/api/moderation/queue`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setPendingListings(data.pending_listings || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (listingId) => {
    try {
      const token = localStorage.getItem('access_token');
      await fetch(`${API_URL}/api/moderation/approve-listing/${listingId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      alert('✅ Listing approved!');
      fetchPendingListings();
    } catch (error) {
      alert('Error approving listing');
    }
  };

  const handleReject = async (listingId) => {
    const reason = prompt('Rejection reason:');
    if (!reason) return;
    
    try {
      const token = localStorage.getItem('access_token');
      await fetch(`${API_URL}/api/moderation/reject-listing/${listingId}?reason=${encodeURIComponent(reason)}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      alert('❌ Listing rejected');
      fetchPendingListings();
    } catch (error) {
      alert('Error rejecting listing');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-3xl">🌌</span>
            <h1 className="text-2xl font-bold aurora-text">Tradepost</h1>
          </Link>
          <div className="flex items-center space-x-4">
            <Link to="/dashboard" className="text-gray-700 hover:text-purple-600">← Back to Dashboard</Link>
            <button onClick={logout} className="btn-secondary">Logout</button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">🛡️ Moderation Dashboard</h2>
          <p className="text-gray-600">Review and approve pending listings</p>
        </div>

        {loading ? (
          <div className="text-center py-12"><div className="spinner mx-auto"></div></div>
        ) : pendingListings.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="text-6xl mb-4">✅</div>
            <h3 className="text-2xl font-bold mb-2">All clear!</h3>
            <p className="text-gray-600">No listings pending review</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingListings.map(listing => (
              <div key={listing.id} className="card p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold mb-2">{listing.title}</h3>
                    <p className="text-gray-700 mb-3">{listing.description}</p>
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <span>📍 {listing.location?.town}</span>
                      {listing.price && <span>💰 R {listing.price.toLocaleString()}</span>}
                      <span>📂 {listing.category}</span>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button onClick={() => handleApprove(listing.id)} className="bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 font-semibold">✓ Approve</button>
                    <button onClick={() => handleReject(listing.id)} className="bg-red-500 text-white px-6 py-3 rounded-lg hover:bg-red-600 font-semibold">✗ Reject</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedListing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="card max-w-2xl w-full p-8">
            <h2 className="text-2xl font-bold mb-4">{selectedListing.title}</h2>
            <p className="text-gray-700 mb-4">{selectedListing.description}</p>
            <button onClick={() => setSelectedListing(null)} className="btn-primary">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ModerationPage;