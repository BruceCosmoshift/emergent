import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

// Import pages (we'll create these)
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BrowseListings from './pages/BrowseListings';
import ListingDetail from './pages/ListingDetail';
import CreateListing from './pages/CreateListing';
import Dashboard from './pages/Dashboard';
import ProfilePage from './pages/ProfilePage';
import VerificationPage from './pages/VerificationPage';
import SafetyAlertsPage from './pages/SafetyAlertsPage';
import RefundsPage from './pages/RefundsPage';
import CancellationsPage from './pages/CancellationsPage';
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';
import NoAffiliatesPage from './pages/NoAffiliatesPage';
import ContactPage from './pages/ContactPage';

// API configuration
const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Auth context
export const AuthContext = React.createContext();

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in (check localStorage for token)
    const token = localStorage.getItem('access_token');
    if (token) {
      // Fetch user profile
      fetchUserProfile(token);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUserProfile = async (token) => {
    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        // Invalid token, clear it
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = (token, refreshToken, userData) => {
    localStorage.setItem('access_token', token);
    localStorage.setItem('refresh_token', refreshToken);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
        <div className="text-white text-2xl">Loading Tradepost...</div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, API_URL }}>
      <Router>
        <div className="App min-h-screen bg-gray-50">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/browse" element={<BrowseListings />} />
            <Route path="/listing/:id" element={<ListingDetail />} />
            <Route path="/safety-alerts" element={<SafetyAlertsPage />} />
            <Route path="/refunds" element={<RefundsPage />} />
            <Route path="/cancellations" element={<CancellationsPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/no-affiliates" element={<NoAffiliatesPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route 
              path="/create-listing" 
              element={user ? <CreateListing /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/dashboard" 
              element={user ? <Dashboard /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/profile" 
              element={user ? <ProfilePage /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/verification" 
              element={user ? <VerificationPage /> : <Navigate to="/login" />} 
            />
          </Routes>
        </div>
      </Router>
    </AuthContext.Provider>
  );
}

export default App;
