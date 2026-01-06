import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';

function LandingPage() {
  const { user, API_URL } = useContext(AuthContext);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Fetch categories
    fetch(`${API_URL}/api/categories`)
      .then(res => res.json())
      .then(data => setCategories(data.categories.slice(0, 8))) // First 8 categories
      .catch(err => console.error('Error fetching categories:', err));
  }, [API_URL]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/browse?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <div className="landing-page">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div className="flex items-center space-x-2">
            <span className="text-3xl">🌌</span>
            <h1 className="text-2xl font-bold aurora-text">Tradepost</h1>
          </div>
          
          <nav className="hidden md:flex items-center space-x-6">
            <Link to="/browse" className="text-gray-700 hover:text-purple-600 font-medium">
              Browse
            </Link>
            {user ? (
              <>
                <Link to="/create-listing" className="text-gray-700 hover:text-purple-600 font-medium">
                  Post Listing
                </Link>
                <Link to="/dashboard" className="text-gray-700 hover:text-purple-600 font-medium">
                  Dashboard
                </Link>
                <Link to="/profile" className="btn-primary">
                  My Account
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-700 hover:text-purple-600 font-medium">
                  Login
                </Link>
                <Link to="/register" className="btn-primary">
                  Sign Up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section with Aurora Background */}
      <section className="aurora-bg py-20 px-4">
        <div className="max-w-4xl mx-auto text-center text-white fade-in">
          <h2 className="text-5xl md:text-6xl font-bold mb-6">
            Buy, Sell, Connect
          </h2>
          <p className="text-xl md:text-2xl mb-8 opacity-90">
            South Africa's marketplace for everything
          </p>
          
          {/* Search Bar */}
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
            <div className="bg-white rounded-full shadow-2xl p-2 flex items-center">
              <input
                type="text"
                placeholder="Search for anything..."
                className="flex-1 px-6 py-3 rounded-full focus:outline-none text-gray-800"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn-primary rounded-full">
                Search
              </button>
            </div>
          </form>

          {/* Quick Links */}
          <div className="mt-8 flex justify-center space-x-4">
            <Link to="/browse?type=buy_sell" className="bg-white/20 backdrop-blur-sm px-6 py-2 rounded-full hover:bg-white/30 transition">
              Buy & Sell
            </Link>
            <Link to="/browse?type=job" className="bg-white/20 backdrop-blur-sm px-6 py-2 rounded-full hover:bg-white/30 transition">
              Jobs
            </Link>
            <Link to="/browse?type=service" className="bg-white/20 backdrop-blur-sm px-6 py-2 rounded-full hover:bg-white/30 transition">
              Services
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h3 className="text-3xl font-bold text-center mb-12 aurora-text">
          Browse by Category
        </h3>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {categories.map(category => (
            <Link
              key={category.id}
              to={`/browse?category=${category.id}`}
              className="card text-center p-6 hover:shadow-2xl transition-all"
            >
              <div className="category-icon">{category.icon}</div>
              <h4 className="font-semibold text-lg">{category.name}</h4>
            </Link>
          ))}
        </div>

        <div className="text-center mt-8">
          <Link to="/browse" className="btn-outline">
            View All Categories
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-gray-100 py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <h3 className="text-3xl font-bold text-center mb-12 aurora-text">
            Why Choose Tradepost?
          </h3>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="card p-8 text-center">
              <div className="text-5xl mb-4">🔒</div>
              <h4 className="text-xl font-bold mb-3">Safe & Verified</h4>
              <p className="text-gray-600">
                AI-powered verification system ensures authentic users and safe transactions
              </p>
            </div>
            
            <div className="card p-8 text-center">
              <div className="text-5xl mb-4">📍</div>
              <h4 className="text-xl font-bold mb-3">Location-Based</h4>
              <p className="text-gray-600">
                Find what you need near you with smart radius search
              </p>
            </div>
            
            <div className="card p-8 text-center">
              <div className="text-5xl mb-4">⚡</div>
              <h4 className="text-xl font-bold mb-3">Fast & Easy</h4>
              <p className="text-gray-600">
                Post your listing in minutes and start connecting with buyers
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 aurora-bg">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h3 className="text-4xl font-bold mb-6">
            Ready to Start Trading?
          </h3>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of South Africans buying and selling on Tradepost
          </p>
          <div className="flex justify-center space-x-4">
            <Link to="/register" className="bg-white text-purple-600 px-8 py-4 rounded-lg font-bold text-lg hover:bg-gray-100 transition">
              Create Free Account
            </Link>
            <Link to="/browse" className="border-2 border-white px-8 py-4 rounded-lg font-bold text-lg hover:bg-white/10 transition">
              Browse Listings
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <h5 className="font-bold text-lg mb-4 flex items-center">
                <span className="text-2xl mr-2">🌌</span>
                Tradepost
              </h5>
              <p className="text-gray-400">
                South Africa's premier marketplace for buying, selling, and connecting.
              </p>
            </div>
            
            <div>
              <h5 className="font-bold text-lg mb-4">Quick Links</h5>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/browse" className="hover:text-white">Browse Listings</Link></li>
                <li><Link to="/register" className="hover:text-white">Sign Up</Link></li>
                <li><Link to="/create-listing" className="hover:text-white">Post Listing</Link></li>
              </ul>
            </div>
            
            <div>
              <h5 className="font-bold text-lg mb-4">Support</h5>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><a href="#" className="hover:text-white">Safety Tips</a></li>
                <li><a href="#" className="hover:text-white">Contact Us</a></li>
              </ul>
            </div>
            
            <div>
              <h5 className="font-bold text-lg mb-4">Legal</h5>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Terms & Conditions</a></li>
                <li><a href="#" className="hover:text-white">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white">Cookie Policy</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>&copy; 2025 Cosmoshift - Tradepost. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
