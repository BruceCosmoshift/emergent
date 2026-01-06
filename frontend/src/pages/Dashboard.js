import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';

function Dashboard() {
  const { API_URL, user, logout } = useContext(AuthContext);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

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
            <button onClick={logout} className="text-gray-600 hover:text-gray-900">Logout</button>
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
              </div>
              <div className="border-t pt-4 space-y-2">
                <Link to="/dashboard" className="block px-4 py-2 rounded bg-purple-100 text-purple-700 font-semibold">My Listings</Link>
                <Link to="/verification" className="block px-4 py-2 rounded hover:bg-gray-100">Verification</Link>
                <Link to="/safety-alerts" className="block px-4 py-2 rounded hover:bg-gray-100">Safety Alerts</Link>
                <Link to="/profile" className="block px-4 py-2 rounded hover:bg-gray-100">Profile Settings</Link>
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
              <div className="text-center py-12">
                <div className="spinner mx-auto"></div>
              </div>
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
                  <div key={listing.id} className="card p-6 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-24 h-24 bg-gradient-to-br from-purple-400 to-pink-400 rounded-lg flex items-center justify-center text-white text-3xl">
                        📦
                      </div>
                      <div>
                        <h4 className="font-bold text-lg">{listing.title}</h4>
                        <p className="text-gray-600">{listing.status}</p>
                        {listing.price && (
                          <p className="text-purple-600 font-semibold">R {listing.price.toLocaleString()}</p>
                        )}
                      </div>
                    </div>
                    <Link to={`/listing/${listing.id}`} className="btn-secondary">View</Link>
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

export default Dashboard;