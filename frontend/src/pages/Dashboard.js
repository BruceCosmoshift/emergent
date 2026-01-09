import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';

function Dashboard() {
  const { API_URL, user, logout } = useContext(AuthContext);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState(null);

  useEffect(() => {
    fetchMyListings();
  }, []);

  const fetchMyListings = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_URL}/api/listings/my/all`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setListings(data.listings || []);
    } catch (error) {
      console.error('Error fetching listings:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      'pending_review': <span className="badge bg-yellow-100 text-yellow-800">⏳ Under Review</span>,
      'active': <span className="badge bg-green-100 text-green-800">✓ Active</span>,
      'draft': <span className="badge bg-gray-100 text-gray-800">📝 Draft</span>,
      'rejected': <span className="badge bg-red-100 text-red-800">✗ Rejected</span>,
      'paused': <span className="badge bg-blue-100 text-blue-800">⏸ Paused</span>
    };
    return badges[status] || <span className="badge">{status}</span>;
  };

  const handleDelete = async (listingId) => {
    if (!window.confirm('Delete this listing?')) return;
    
    try {
      const token = localStorage.getItem('access_token');
      await fetch(`${API_URL}/api/listings/${listingId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchMyListings();
    } catch (error) {
      alert('Error deleting listing');
    }
  };

  if (selectedListing) {
    return (
      <ListingDetailModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
        onDelete={handleDelete}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-3xl">🌌</span>
            <h1 className="text-2xl font-bold aurora-text">Tradepost</h1>
          </Link>
          <div className="flex items-center space-x-4">
            <Link to="/create-listing" className="btn-primary">Post Listing</Link>
            {user?.is_moderator && (
              <Link to="/moderation" className="bg-orange-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-orange-600">🛡️ Moderator</Link>
            )}
            <div className="relative group">
              <button className="flex items-center space-x-2 hover:bg-gray-100 px-3 py-2 rounded">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-bold">
                  {user?.full_name ? user.full_name[0].toUpperCase() : '👤'}
                </div>
              </button>
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl py-2 hidden group-hover:block">
                <Link to="/profile" className="block px-4 py-2 hover:bg-gray-100">My Profile</Link>
                <Link to="/verification" className="block px-4 py-2 hover:bg-gray-100">Verification</Link>
                <Link to="/safety-alerts" className="block px-4 py-2 hover:bg-gray-100">Safety Alerts</Link>
                <hr className="my-2" />
                <button onClick={logout} className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-red-600">Logout</button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-4 gap-8">
          <aside className="md:col-span-1">
            <div className="card p-6">
              <div className="text-center mb-4">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full mx-auto mb-3 flex items-center justify-center text-white text-2xl">
                  {user?.full_name ? user.full_name[0].toUpperCase() : '👤'}
                </div>
                <h3 className="font-bold text-lg">{user?.full_name || 'User'}</h3>
                <p className="text-sm text-gray-600">{user?.email}</p>
                {user?.is_moderator && <p className="text-xs text-orange-600 font-semibold mt-1">🛡️ Moderator</p>}
              </div>
              <div className="border-t pt-4 space-y-2">
                <Link to="/dashboard" className="block px-4 py-2 rounded bg-purple-100 text-purple-700 font-semibold">My Listings</Link>
                <Link to="/verification" className="block px-4 py-2 rounded hover:bg-gray-100">Verification</Link>
                <Link to="/safety-alerts" className="block px-4 py-2 rounded hover:bg-gray-100">Safety Alerts</Link>
                <Link to="/profile" className="block px-4 py-2 rounded hover:bg-gray-100">Profile Settings</Link>
                {user?.is_moderator && (
                  <Link to="/moderation" className="block px-4 py-2 rounded bg-orange-50 text-orange-700 hover:bg-orange-100">🛡️ Moderation</Link>
                )}
                <button onClick={logout} className="block w-full text-left px-4 py-2 rounded hover:bg-gray-100 text-red-600">Logout</button>
              </div>
            </div>
          </aside>

          <main className="md:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">My Listings</h2>
              <Link to="/create-listing" className="btn-primary">+ Create Listing</Link>
            </div>

            {loading ? (
              <div className="text-center py-12"><div className="spinner mx-auto"></div></div>
            ) : listings.length === 0 ? (
              <div className="card p-12 text-center">
                <div className="text-6xl mb-4">📭</div>
                <h3 className="text-xl font-bold mb-2">No listings yet</h3>
                <p className="text-gray-600 mb-6">Create your first listing to get started</p>
                <Link to="/create-listing" className="btn-primary">Create Listing</Link>
              </div>
            ) : (
              <div className="space-y-4">
                {listings.map(listing => (
                  <div key={listing.id} className="card p-6 hover:shadow-lg transition">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 flex-1 cursor-pointer" onClick={() => setSelectedListing(listing)}>
                        <div className="w-24 h-24 bg-gradient-to-br from-purple-400 to-pink-400 rounded-lg flex items-center justify-center text-white text-3xl">
                          📦
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h4 className="font-bold text-lg">{listing.title}</h4>
                            {getStatusBadge(listing.status)}
                          </div>
                          {listing.price && (
                            <p className="text-purple-600 font-semibold">R {listing.price.toLocaleString()}</p>
                          )}
                          <p className="text-sm text-gray-600">📍 {listing.location?.town}</p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button onClick={() => setSelectedListing(listing)} className="btn-secondary">View</button>
                        <button onClick={() => handleDelete(listing.id)} className="bg-red-100 text-red-700 px-4 py-2 rounded-lg hover:bg-red-200">Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

function ListingDetailModal({ listing, onClose, onDelete }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="card max-w-4xl w-full p-8 my-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold">{listing.title}</h2>
          <button onClick={onClose} className="text-3xl hover:text-gray-600">×</button>
        </div>

        <div className="space-y-6">
          <div>
            {listing.price && <p className="text-3xl font-bold text-purple-600">R {listing.price.toLocaleString()}</p>}
            <p className="text-gray-600">Status: {listing.status}</p>
          </div>

          <div>
            <h3 className="font-bold mb-2">Description</h3>
            <p className="text-gray-700">{listing.description}</p>
          </div>

          <div>
            <h3 className="font-bold mb-2">Location</h3>
            <p className="text-gray-700">📍 {listing.location?.town}, {listing.location?.province}</p>
          </div>

          <div className="flex space-x-4">
            <button onClick={onClose} className="btn-secondary flex-1">Close</button>
            <button onClick={() => { onDelete(listing.id); onClose(); }} className="bg-red-500 text-white px-6 py-3 rounded-lg hover:bg-red-600 flex-1">Delete Listing</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;