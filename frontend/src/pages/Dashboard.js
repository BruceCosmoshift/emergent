import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';

function Dashboard() {
  const { API_URL, user, logout } = useContext(AuthContext);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState(null);
  const [editMode, setEditMode] = useState(false);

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
      'paused': <span className="badge bg-blue-100 text-blue-800">⏸ Paused</span>,
      'sold': <span className="badge bg-purple-100 text-purple-800">💰 Sold</span>,
      'expired': <span className="badge bg-gray-100 text-gray-600">⌛ Expired</span>
    };
    return badges[status] || <span className="badge">{status}</span>;
  };

  const handleDelete = async (listingId) => {
    if (!window.confirm('Are you sure you want to delete this listing? This action cannot be undone.')) return;
    
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_URL}/api/listings/${listingId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        alert('✅ Listing deleted successfully');
        fetchMyListings();
        setSelectedListing(null);
      } else {
        alert('Error deleting listing');
      }
    } catch (error) {
      alert('Error deleting listing');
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
            <Link to="/browse" className="text-gray-700 hover:text-purple-600">Browse</Link>
            <Link to="/create-listing" className="btn-primary">Post Listing</Link>
            {user?.is_moderator && (
              <Link to="/moderation" className="bg-orange-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-orange-600" data-testid="moderator-link">🛡️ Moderator</Link>
            )}
            <div className="relative group">
              <Link to="/profile" className="flex items-center space-x-2 hover:bg-gray-100 px-3 py-2 rounded" data-testid="profile-link">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-bold overflow-hidden">
                  {user?.avatar_url ? (
                    <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    user?.full_name ? user.full_name[0].toUpperCase() : '👤'
                  )}
                </div>
              </Link>
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl py-2 hidden group-hover:block z-50">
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
              <Link to="/profile" className="block text-center mb-4">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full mx-auto mb-3 flex items-center justify-center text-white text-2xl overflow-hidden">
                  {user?.avatar_url ? (
                    <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    user?.full_name ? user.full_name[0].toUpperCase() : '👤'
                  )}
                </div>
                <h3 className="font-bold text-lg">{user?.full_name || 'User'}</h3>
                <p className="text-sm text-gray-600">{user?.email}</p>
                {user?.is_moderator && <p className="text-xs text-orange-600 font-semibold mt-1">🛡️ Moderator</p>}
                <p className="text-xs text-purple-600 font-semibold mt-1 capitalize">📊 {user?.subscription?.tier || 'Free'} Plan</p>
              </Link>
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
              <Link to="/create-listing" className="btn-primary" data-testid="create-listing-btn">+ Create Listing</Link>
            </div>

            {loading ? (
              <div className="text-center py-12"><div className="spinner mx-auto"></div></div>
            ) : listings.length === 0 ? (
              <div className="card p-12 text-center" data-testid="no-listings">
                <div className="text-6xl mb-4">📭</div>
                <h3 className="text-xl font-bold mb-2">No listings yet</h3>
                <p className="text-gray-600 mb-6">Create your first listing to get started</p>
                <Link to="/create-listing" className="btn-primary">Create Listing</Link>
              </div>
            ) : (
              <div className="space-y-4" data-testid="listings-list">
                {listings.map(listing => (
                  <div key={listing.id} className="card p-6 hover:shadow-lg transition" data-testid={`listing-${listing.id}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 flex-1 cursor-pointer" onClick={() => setSelectedListing(listing)}>
                        <div className="w-24 h-24 bg-gradient-to-br from-purple-400 to-pink-400 rounded-lg flex items-center justify-center text-white text-3xl overflow-hidden">
                          {listing.images && listing.images.length > 0 ? (
                            <img src={listing.images[0].url} alt={listing.title} className="w-full h-full object-cover" />
                          ) : (
                            '📦'
                          )}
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
                          {listing.status === 'rejected' && listing.rejection_reason && (
                            <p className="text-sm text-red-600 mt-1">Reason: {listing.rejection_reason}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button onClick={() => setSelectedListing(listing)} className="btn-secondary" data-testid={`view-${listing.id}`}>View</button>
                        <button onClick={() => { setSelectedListing(listing); setEditMode(true); }} className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg hover:bg-blue-200" data-testid={`edit-${listing.id}`}>Edit</button>
                        <button onClick={() => handleDelete(listing.id)} className="bg-red-100 text-red-700 px-4 py-2 rounded-lg hover:bg-red-200" data-testid={`delete-${listing.id}`}>Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {selectedListing && !editMode && (
        <ListingDetailModal
          listing={selectedListing}
          onClose={() => setSelectedListing(null)}
          onDelete={handleDelete}
          onEdit={() => setEditMode(true)}
          getStatusBadge={getStatusBadge}
        />
      )}

      {selectedListing && editMode && (
        <EditListingModal
          listing={selectedListing}
          onClose={() => { setSelectedListing(null); setEditMode(false); }}
          onSave={() => { fetchMyListings(); setSelectedListing(null); setEditMode(false); }}
          API_URL={API_URL}
        />
      )}
    </div>
  );
}

function ListingDetailModal({ listing, onClose, onDelete, onEdit, getStatusBadge }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto" data-testid="listing-modal">
      <div className="card max-w-4xl w-full p-8 my-8">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <h2 className="text-3xl font-bold">{listing.title}</h2>
            {getStatusBadge(listing.status)}
          </div>
          <button onClick={onClose} className="text-3xl hover:text-gray-600">×</button>
        </div>

        <div className="space-y-6">
          {listing.images && listing.images.length > 0 && (
            <div className="grid grid-cols-3 gap-4">
              {listing.images.map((img, idx) => (
                <img key={idx} src={img.url} alt={`${listing.title} ${idx + 1}`} className="w-full h-32 object-cover rounded-lg" />
              ))}
            </div>
          )}

          <div>
            {listing.price && <p className="text-3xl font-bold text-purple-600">R {listing.price.toLocaleString()}</p>}
            {listing.negotiable && <p className="text-sm text-gray-600">Price is negotiable</p>}
          </div>

          <div>
            <h3 className="font-bold mb-2">Description</h3>
            <p className="text-gray-700 whitespace-pre-wrap">{listing.description}</p>
          </div>

          <div>
            <h3 className="font-bold mb-2">Location</h3>
            <p className="text-gray-700">📍 {listing.location?.town}, {listing.location?.province}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
            <p>Category: {listing.category}</p>
            <p>Type: {listing.listing_type}</p>
            <p>Views: {listing.view_count || 0}</p>
            <p>Created: {new Date(listing.created_at).toLocaleDateString()}</p>
          </div>

          {listing.status === 'rejected' && listing.rejection_reason && (
            <div className="bg-red-50 p-4 rounded-lg">
              <h4 className="font-bold text-red-800">Rejection Reason:</h4>
              <p className="text-red-700">{listing.rejection_reason}</p>
            </div>
          )}

          <div className="flex space-x-4 pt-4 border-t">
            <button onClick={onEdit} className="btn-primary flex-1" data-testid="edit-listing-btn">Edit Listing</button>
            <button onClick={onClose} className="btn-secondary flex-1">Close</button>
            <button onClick={() => { onDelete(listing.id); onClose(); }} className="bg-red-500 text-white px-6 py-3 rounded-lg hover:bg-red-600 flex-1">Delete</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditListingModal({ listing, onClose, onSave, API_URL }) {
  const [formData, setFormData] = useState({
    title: listing.title || '',
    description: listing.description || '',
    price: listing.price || '',
    negotiable: listing.negotiable || false,
    location: listing.location || { town: '', province: 'Gauteng' }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('location.')) {
      const locationField = name.split('.')[1];
      setFormData({
        ...formData,
        location: { ...formData.location, [locationField]: value }
      });
    } else {
      setFormData({
        ...formData,
        [name]: type === 'checkbox' ? checked : value
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_URL}/api/listings/${listing.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          price: formData.price ? parseFloat(formData.price) : null
        })
      });

      if (response.ok) {
        alert('✅ Listing updated successfully! It will be reviewed again if content changed.');
        onSave();
      } else {
        const data = await response.json();
        setError(data.detail || 'Failed to update listing');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto" data-testid="edit-listing-modal">
      <div className="card max-w-2xl w-full p-8 my-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Edit Listing</h2>
          <button onClick={onClose} className="text-3xl hover:text-gray-600">×</button>
        </div>

        {error && <div className="alert alert-error mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-700 font-medium mb-2">Title</label>
            <input
              type="text"
              name="title"
              className="input"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">Description</label>
            <textarea
              name="description"
              className="input"
              rows="4"
              value={formData.description}
              onChange={handleChange}
              required
            ></textarea>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">Price (ZAR)</label>
              <input
                type="number"
                name="price"
                className="input"
                value={formData.price}
                onChange={handleChange}
                step="0.01"
              />
            </div>
            <div className="flex items-center pt-8">
              <input
                type="checkbox"
                name="negotiable"
                id="negotiable"
                checked={formData.negotiable}
                onChange={handleChange}
                className="mr-2"
              />
              <label htmlFor="negotiable">Price is negotiable</label>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">Town/City</label>
              <input
                type="text"
                name="location.town"
                className="input"
                value={formData.location.town}
                onChange={handleChange}
              />
            </div>
            <div>
              <label className="block text-gray-700 font-medium mb-2">Province</label>
              <select name="location.province" className="input" value={formData.location.province} onChange={handleChange}>
                <option value="Gauteng">Gauteng</option>
                <option value="Western Cape">Western Cape</option>
                <option value="KwaZulu-Natal">KwaZulu-Natal</option>
                <option value="Eastern Cape">Eastern Cape</option>
                <option value="Free State">Free State</option>
                <option value="Limpopo">Limpopo</option>
                <option value="Mpumalanga">Mpumalanga</option>
                <option value="Northern Cape">Northern Cape</option>
                <option value="North West">North West</option>
              </select>
            </div>
          </div>

          <div className="bg-yellow-50 p-4 rounded-lg text-sm text-yellow-800">
            ⚠️ Note: If you change the title or description, your listing will be sent for review again before it becomes public.
          </div>

          <div className="flex space-x-4 pt-4">
            <button type="submit" className="btn-primary flex-1" disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Dashboard;
