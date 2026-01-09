import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import Header from '../components/Header';

function LandingPage() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/browse?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  const currentTier = user?.subscription?.tier || 'free';

  return (
    <div className="landing-page">
      {/* Header */}
      <Header />

      {/* Hero Section */}
      <section className="aurora-bg py-16 px-4">
        <div className="max-w-4xl mx-auto text-center text-white">
          <p className="text-sm opacity-90 mb-2">Powered by Cosmoshift</p>
          <h2 className="text-5xl md:text-6xl font-bold mb-4">TradePost</h2>
          <p className="text-2xl mb-8">A trusted place to list, discover, and connect.</p>
          <p className="text-xl mb-8 opacity-90">Advertise smarter. Discover faster.</p>
          
          {/* Search Bar */}
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto mb-6">
            <div className="bg-white rounded-full shadow-2xl p-2 flex items-center">
              <input
                type="text"
                placeholder="Search for anything..."
                className="flex-1 px-6 py-3 rounded-full focus:outline-none text-gray-800"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="search-input"
              />
              <button type="submit" className="btn-primary rounded-full" data-testid="search-btn">
                Search
              </button>
            </div>
          </form>

          {/* Quick Actions for logged-in users */}
          {user && (
            <div className="flex justify-center space-x-4 mb-6">
              <Link to="/create-listing" className="bg-white/20 backdrop-blur px-6 py-3 rounded-lg hover:bg-white/30 transition" data-testid="quick-create-listing">
                + Post a Listing
              </Link>
              <Link to="/dashboard" className="bg-white/20 backdrop-blur px-6 py-3 rounded-lg hover:bg-white/30 transition" data-testid="quick-dashboard">
                My Dashboard
              </Link>
            </div>
          )}

          <div className="flex justify-center space-x-4 text-sm">
            <a href="#about" className="hover:underline">About</a>
            <a href="#pricing" className="hover:underline">Pricing</a>
            <a href="#roadmap" className="hover:underline">Future Growth</a>
            <a href="https://cosmoshift.app" className="hover:underline">Cosmoshift</a>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-bold mb-4 aurora-text">About</h3>
          <h4 className="text-2xl font-semibold mb-6">Built for people and businesses</h4>
        </div>

        <div className="max-w-4xl mx-auto mb-12">
          <p className="text-lg text-gray-700 leading-relaxed mb-6">
            TradePost is a South African marketplace for advertising what you want to sell, the services you offer, 
            or job opportunities. We're not an online shop — we're a classifieds platform where buyers and sellers 
            connect and handle transactions privately. Think of us as a more trusted, modern Gumtree with verified 
            users and AI-powered moderation.
          </p>
          <p className="text-lg text-gray-700 leading-relaxed">
            Whether you're an individual selling a car or a business looking for exposure, TradePost gives you the 
            tools to reach the right people. Payments for platform features (like boosts and subscriptions) are 
            handled securely via PayFast and PayStack. Buyer–seller transactions happen privately, outside the platform.
          </p>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          <div className="card p-6">
            <h5 className="font-bold mb-3">Verified users</h5>
            <p className="text-gray-600 text-sm">ID and business document verification powered by AI.</p>
          </div>
          <div className="card p-6">
            <h5 className="font-bold mb-3">Private transactions</h5>
            <p className="text-gray-600 text-sm">We don't process buyer–seller payments — those remain private.</p>
          </div>
          <div className="card p-6">
            <h5 className="font-bold mb-3">Business-ready</h5>
            <p className="text-gray-600 text-sm">Branding, grouped listings, and boosted visibility as you grow.</p>
          </div>
          <div className="card p-6">
            <h5 className="font-bold mb-3">Global roadmap</h5>
            <p className="text-gray-600 text-sm">International expansion with PayPal for platform fees abroad.</p>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="bg-gray-100 py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <h3 className="text-3xl font-bold text-center mb-4 aurora-text">Pricing</h3>
          <p className="text-center text-gray-600 mb-12">
            {user ? `You're on the ${currentTier.charAt(0).toUpperCase() + currentTier.slice(1)} plan` : 'Start free. Scale when you\'re ready.'}
          </p>
          
          <div className="grid md:grid-cols-4 gap-6">
            <div className={`card p-8 ${user && currentTier === 'free' ? 'ring-2 ring-green-500' : ''}`}>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-2xl font-bold">Free</h4>
                {user && currentTier === 'free' && <span className="badge bg-green-100 text-green-800">Current</span>}
              </div>
              <p className="text-4xl font-bold text-purple-600 mb-4">R0</p>
              <p className="text-gray-600 mb-6">Basic listings for everyone</p>
              <ul className="space-y-2 mb-6 text-sm">
                <li>✓ Post standard adverts</li>
                <li>✓ Local discovery</li>
                <li>✓ Profile verification</li>
              </ul>
              {user ? (
                currentTier === 'free' ? (
                  <span className="btn-secondary w-full block text-center cursor-default">Your Plan</span>
                ) : (
                  <span className="btn-secondary w-full block text-center cursor-default opacity-50">-</span>
                )
              ) : (
                <Link to="/register" className="btn-primary w-full block text-center" data-testid="free-plan-btn">Get started</Link>
              )}
            </div>

            <div className={`card p-8 ${user && currentTier === 'starter' ? 'ring-2 ring-green-500' : ''}`}>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-2xl font-bold">Premium</h4>
                {user && currentTier === 'starter' && <span className="badge bg-green-100 text-green-800">Current</span>}
              </div>
              <p className="text-4xl font-bold text-purple-600 mb-4">R49–R99/mo</p>
              <p className="text-gray-600 mb-6">More reach and tools</p>
              <ul className="space-y-2 mb-6 text-sm">
                <li>✓ Boosted placement</li>
                <li>✓ Priority exposure</li>
                <li>✓ Multiple active ads</li>
              </ul>
              {user ? (
                currentTier === 'starter' ? (
                  <span className="btn-secondary w-full block text-center cursor-default">Your Plan</span>
                ) : currentTier === 'free' ? (
                  <button className="btn-primary w-full" data-testid="upgrade-starter-btn">Upgrade</button>
                ) : (
                  <span className="btn-secondary w-full block text-center cursor-default opacity-50">-</span>
                )
              ) : (
                <Link to="/register" className="btn-primary w-full block text-center">Upgrade</Link>
              )}
            </div>

            <div className={`card p-8 ${user && currentTier === 'standard' ? 'ring-2 ring-green-500' : 'ring-2 ring-purple-600'}`}>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-2xl font-bold">Business</h4>
                {user && currentTier === 'standard' ? (
                  <span className="badge bg-green-100 text-green-800">Current</span>
                ) : (
                  <span className="badge bg-purple-100 text-purple-800">Popular</span>
                )}
              </div>
              <p className="text-4xl font-bold text-purple-600 mb-4">R199–R299/mo</p>
              <p className="text-gray-600 mb-6">For SMEs</p>
              <ul className="space-y-2 mb-6 text-sm">
                <li>✓ Branding options</li>
                <li>✓ Bulk listings</li>
                <li>✓ Team access (soon)</li>
              </ul>
              {user ? (
                currentTier === 'standard' ? (
                  <span className="btn-secondary w-full block text-center cursor-default">Your Plan</span>
                ) : ['free', 'starter'].includes(currentTier) ? (
                  <button className="btn-primary w-full" data-testid="upgrade-standard-btn">Upgrade</button>
                ) : (
                  <span className="btn-secondary w-full block text-center cursor-default opacity-50">-</span>
                )
              ) : (
                <Link to="/register" className="btn-primary w-full block text-center">Choose plan</Link>
              )}
            </div>

            <div className={`card p-8 ${user && currentTier === 'enterprise' ? 'ring-2 ring-green-500' : ''}`}>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-2xl font-bold">Enterprise</h4>
                {user && currentTier === 'enterprise' && <span className="badge bg-green-100 text-green-800">Current</span>}
              </div>
              <p className="text-4xl font-bold text-purple-600 mb-4">Custom</p>
              <p className="text-gray-600 mb-6">For agencies & large orgs</p>
              <ul className="space-y-2 mb-6 text-sm">
                <li>✓ Account manager</li>
                <li>✓ API & bulk tools</li>
                <li>✓ Custom placements</li>
              </ul>
              {user ? (
                currentTier === 'enterprise' ? (
                  <span className="btn-secondary w-full block text-center cursor-default">Your Plan</span>
                ) : (
                  <Link to="/contact" className="btn-outline w-full block text-center" data-testid="contact-enterprise-btn">Contact us</Link>
                )
              ) : (
                <Link to="/contact" className="btn-outline w-full block text-center">Contact us</Link>
              )}
            </div>
          </div>

          <p className="text-center text-sm text-gray-600 mt-8">
            Platform-related payments are processed via PayFast. Buyer–seller payments happen privately outside the platform.
          </p>
        </div>
      </section>

      {/* Roadmap Section */}
      <section id="roadmap" className="max-w-7xl mx-auto px-4 py-16">
        <h3 className="text-3xl font-bold text-center mb-4 aurora-text">Roadmap</h3>
        <p className="text-center text-gray-600 mb-12">Future growth & international rollout</p>
        
        <div className="max-w-4xl mx-auto">
          <p className="text-lg text-gray-700 leading-relaxed mb-8">
            We're launching in South Africa and expanding internationally under the Cosmoshift brand. As we go abroad, 
            PayPal will be added for subscriptions and feature upgrades. The platform will introduce more sections over time — 
            services, jobs, rentals, and community notices — always with clear rules and verification.
          </p>

          <ul className="space-y-3 text-gray-700">
            <li className="flex items-start">
              <span className="text-purple-600 mr-2">✓</span>
              Sections for services, jobs, rentals, and community
            </li>
            <li className="flex items-start">
              <span className="text-purple-600 mr-2">✓</span>
              Enhanced moderation & verified badges
            </li>
            <li className="flex items-start">
              <span className="text-purple-600 mr-2">✓</span>
              Bulk tools and APIs for businesses
            </li>
            <li className="flex items-start">
              <span className="text-purple-600 mr-2">✓</span>
              PayPal support for international users
            </li>
          </ul>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-8">
            <p className="text-gray-400 mb-4">
              © 2025 Cosmoshift — Building connections that matter.
            </p>
            <a href="https://cosmoshift.app" className="text-purple-400 hover:text-purple-300">
              Back to Cosmoshift
            </a>
          </div>
          
          <div className="border-t border-gray-800 pt-8 flex justify-center space-x-6 text-sm">
            <Link to="/refunds" className="text-gray-400 hover:text-white">Refunds</Link>
            <Link to="/cancellations" className="text-gray-400 hover:text-white">Cancellations</Link>
            <Link to="/terms" className="text-gray-400 hover:text-white">Terms</Link>
            <Link to="/privacy" className="text-gray-400 hover:text-white">Privacy</Link>
            <Link to="/no-affiliates" className="text-gray-400 hover:text-white">No Affiliate Programs</Link>
            <Link to="/contact" className="text-gray-400 hover:text-white">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
