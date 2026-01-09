import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';

function ProfilePage() {
  const { user, API_URL, logout } = useContext(AuthContext);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    bio: user?.bio || ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setMessage('✅ Profile updated successfully!');
        setEditing(false);
        // Refresh the page to get updated user data
        window.location.reload();
      } else {
        setMessage('❌ Failed to update profile');
      }
    } catch (error) {
      setMessage('❌ Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const tierColors = {
    free: 'bg-gray-100 text-gray-800',
    starter: 'bg-blue-100 text-blue-800',
    standard: 'bg-purple-100 text-purple-800',
    enterprise: 'bg-yellow-100 text-yellow-800'
  };

  const tierBenefits = {
    free: ['2 free listings', '1 image per listing', 'Basic visibility'],
    starter: ['10 listings', '5 images per listing', 'Boosted visibility', 'Priority support'],
    standard: ['30 listings', '5 images per listing', 'Top placement', 'Analytics dashboard'],
    enterprise: ['400+ listings', 'Unlimited images', 'Premium features', 'Dedicated support']
  };

  const currentTier = user?.subscription?.tier || 'free';

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-3xl">🌌</span>
            <h1 className="text-2xl font-bold aurora-text">Tradepost</h1>
          </Link>
          <div className="flex items-center space-x-4">
            <Link to="/dashboard" className="text-purple-600 hover:underline">← Back to Dashboard</Link>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8 aurora-text">Profile Settings</h1>

        {message && (
          <div className={`alert mb-6 ${message.includes('✅') ? 'alert-success' : 'alert-error'}`}>
            {message}
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-8">
          {/* Profile Card */}
          <div className="md:col-span-1">
            <div className="card p-6 text-center">
              <div className="w-32 h-32 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-4xl overflow-hidden">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  user?.full_name ? user.full_name[0].toUpperCase() : '👤'
                )}
              </div>
              <h2 className="text-2xl font-bold">{user?.full_name || 'User'}</h2>
              <p className="text-gray-600 mb-4">{user?.email}</p>
              
              <div className={`badge ${tierColors[currentTier]} text-lg px-4 py-2 mb-4`}>
                {currentTier.charAt(0).toUpperCase() + currentTier.slice(1)} Plan
              </div>

              {user?.is_moderator && (
                <div className="badge bg-orange-100 text-orange-800 text-sm px-3 py-1">
                  🛡️ Moderator
                </div>
              )}

              <div className="mt-6 pt-6 border-t">
                <div className="flex items-center justify-center space-x-2 mb-2">
                  {user?.age_verified ? (
                    <span className="text-green-600">✓ Age Verified</span>
                  ) : (
                    <span className="text-gray-500">○ Not Verified</span>
                  )}
                </div>
                <Link to="/verification" className="text-purple-600 text-sm hover:underline">
                  Manage Verification →
                </Link>
              </div>
            </div>
          </div>

          {/* Details Section */}
          <div className="md:col-span-2 space-y-6">
            {/* Account Info */}
            <div className="card p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">Account Information</h3>
                {!editing && (
                  <button onClick={() => setEditing(true)} className="btn-secondary" data-testid="edit-profile-btn">
                    Edit Profile
                  </button>
                )}
              </div>

              {editing ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-gray-700 font-medium mb-2">Full Name</label>
                    <input
                      type="text"
                      name="full_name"
                      className="input"
                      value={formData.full_name}
                      onChange={handleChange}
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-2">Phone</label>
                    <input
                      type="tel"
                      name="phone"
                      className="input"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+27 xx xxx xxxx"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-2">Bio</label>
                    <textarea
                      name="bio"
                      className="input"
                      rows="3"
                      value={formData.bio}
                      onChange={handleChange}
                      placeholder="Tell others about yourself..."
                    ></textarea>
                  </div>

                  <div className="flex space-x-4">
                    <button type="submit" className="btn-primary" disabled={loading}>
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button type="button" onClick={() => setEditing(false)} className="btn-secondary">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-gray-500 text-sm">Full Name</label>
                    <p className="text-gray-900">{user?.full_name || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-gray-500 text-sm">Email</label>
                    <p className="text-gray-900">{user?.email}</p>
                  </div>
                  <div>
                    <label className="block text-gray-500 text-sm">Phone</label>
                    <p className="text-gray-900">{user?.phone || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-gray-500 text-sm">Bio</label>
                    <p className="text-gray-900">{user?.bio || 'No bio added yet'}</p>
                  </div>
                  <div>
                    <label className="block text-gray-500 text-sm">Member Since</label>
                    <p className="text-gray-900">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Subscription & Credits */}
            <div className="card p-6">
              <h3 className="text-xl font-bold mb-6">Subscription & Credits</h3>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-2">Current Plan</h4>
                  <div className={`badge ${tierColors[currentTier]} text-lg px-4 py-2`}>
                    {currentTier.charAt(0).toUpperCase() + currentTier.slice(1)}
                  </div>
                  <ul className="mt-4 space-y-2 text-sm">
                    {tierBenefits[currentTier]?.map((benefit, idx) => (
                      <li key={idx} className="flex items-center">
                        <span className="text-green-500 mr-2">✓</span>
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-semibold mb-2">Available Credits</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Listing Credits:</span>
                      <span className="font-bold">{user?.credits?.listing_credits || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tier Credits:</span>
                      <span className="font-bold">{user?.credits?.tier_listing_credits || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Highlight Boosts:</span>
                      <span className="font-bold">{user?.credits?.highlight_boosts || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Top Boosts:</span>
                      <span className="font-bold">{user?.credits?.top_boosts || 0}</span>
                    </div>
                  </div>
                </div>
              </div>

              {currentTier === 'free' && (
                <div className="mt-6 p-4 bg-purple-50 rounded-lg">
                  <p className="text-purple-800 font-semibold mb-2">🚀 Upgrade for more features!</p>
                  <p className="text-purple-700 text-sm mb-4">Get more listings, images, and priority placement with our paid plans.</p>
                  <button className="btn-primary" data-testid="upgrade-plan-btn">
                    View Upgrade Options
                  </button>
                </div>
              )}
            </div>

            {/* Danger Zone */}
            <div className="card p-6 border-red-200">
              <h3 className="text-xl font-bold text-red-600 mb-4">Danger Zone</h3>
              <p className="text-gray-600 mb-4">Permanently delete your account and all associated data.</p>
              <button className="bg-red-100 text-red-700 px-4 py-2 rounded-lg hover:bg-red-200">
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
