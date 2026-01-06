import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';

function ProfilePage() {
  const { user } = useContext(AuthContext);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Link to="/dashboard" className="text-purple-600 hover:underline">← Back to Dashboard</Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8 aurora-text">Profile Settings</h1>

        <div className="card p-8">
          <div className="text-center mb-8">
            <div className="w-32 h-32 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-4xl">
              {user?.full_name ? user.full_name[0].toUpperCase() : '👤'}
            </div>
            <h2 className="text-2xl font-bold">{user?.full_name || 'User'}</h2>
            <p className="text-gray-600">{user?.email}</p>
          </div>

          <div className="border-t pt-8 space-y-6">
            <div>
              <label className="block text-gray-700 font-medium mb-2">Full Name</label>
              <input type="text" className="input" value={user?.full_name || ''} readOnly />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">Email</label>
              <input type="email" className="input" value={user?.email || ''} readOnly />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">Account Tier</label>
              <div className="badge badge-verified text-lg">
                {user?.subscription?.tier || 'free'}
              </div>
            </div>

            <div className="pt-6">
              <p className="text-sm text-gray-600">Profile editing features coming soon!</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;