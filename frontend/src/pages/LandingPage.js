import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import Header from '../components/Header';

function LandingPage() {
  const { user, API_URL } = useContext(AuthContext);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/browse?search=${encodeURIComponent(searchQuery)}`);
    }
  };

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
              />
              <button type="submit" className="btn-primary rounded-full">
                Search
              </button>
            </div>
          </form>

          <div className="flex justify-center space-x-4 text-sm">
            <Link to="#about" className="hover:underline">About</Link>
            <Link to="#pricing" className="hover:underline">Pricing</Link>
            <Link to="#roadmap" className="hover:underline">Future Growth</Link>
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
            TradePost is a South African marketplace for advertising listings — built for the general public and growing businesses. 
            We don't process payments between users; we provide the platform and visibility. Platform-related fees (tiers, boosts) 
            are handled securely via PayFast. PayPal will be added for international subscriptions when we expand abroad.
          </p>
          <div className="text-center">
            <Link to="#pricing" className="btn-primary">See pricing</Link>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <div className="text-center">
            <div className="text-5xl mb-4">📋</div>
            <h5 className="font-bold text-lg mb-2">Listing & advertising platform</h5>
          </div>
          <div className="text-center">
            <div className="text-5xl mb-4">💳</div>
            <h5 className="font-bold text-lg mb-2">No buyer–seller payments processed</h5>
          </div>
          <div className="text-center">
            <div className="text-5xl mb-4">📈</div>
            <h5 className="font-bold text-lg mb-2">Grows from solo to enterprise</h5>
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          <div className="card p-6">
            <h5 className="font-bold mb-3">Listings first</h5>
            <p className="text-gray-600 text-sm">Create clear adverts with images and contact options.</p>
          </div>
          <div className="card p-6">
            <h5 className="font-bold mb-3">No escrow</h5>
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
          <p className="text-center text-gray-600 mb-12">Start free. Scale when you're ready.</p>
          
          <div className="grid md:grid-cols-4 gap-6">
            <div className="card p-8">
              <h4 className="text-2xl font-bold mb-2">Free</h4>
              <p className="text-4xl font-bold text-purple-600 mb-4">R0</p>
              <p className="text-gray-600 mb-6">Basic listings for everyone</p>
              <ul className="space-y-2 mb-6 text-sm">
                <li>✓ Post standard adverts</li>
                <li>✓ Local discovery</li>
                <li>✓ Profile verification</li>
              </ul>
              <Link to="/register" className="btn-primary w-full block text-center">Get started</Link>
            </div>

            <div className="card p-8">
              <h4 className="text-2xl font-bold mb-2">Premium</h4>
              <p className="text-4xl font-bold text-purple-600 mb-4">R49–R99/mo</p>
              <p className="text-gray-600 mb-6">More reach and tools</p>
              <ul className="space-y-2 mb-6 text-sm">
                <li>✓ Boosted placement</li>
                <li>✓ Priority exposure</li>
                <li>✓ Multiple active ads</li>
              </ul>
              <Link to="/register" className="btn-primary w-full block text-center">Upgrade</Link>
            </div>

            <div className="card p-8 ring-2 ring-purple-600">
              <h4 className="text-2xl font-bold mb-2">Business</h4>
              <p className="text-4xl font-bold text-purple-600 mb-4">R199–R299/mo</p>
              <p className="text-gray-600 mb-6">For SMEs</p>
              <ul className="space-y-2 mb-6 text-sm">
                <li>✓ Branding options</li>
                <li>✓ Bulk listings</li>
                <li>✓ Team access (soon)</li>
              </ul>
              <Link to="/register" className="btn-primary w-full block text-center">Choose plan</Link>
            </div>

            <div className="card p-8">
              <h4 className="text-2xl font-bold mb-2">Enterprise</h4>
              <p className="text-4xl font-bold text-purple-600 mb-4">Custom</p>
              <p className="text-gray-600 mb-6">For agencies & large orgs</p>
              <ul className="space-y-2 mb-6 text-sm">
                <li>✓ Account manager</li>
                <li>✓ API & bulk tools</li>
                <li>✓ Custom placements</li>
              </ul>
              <Link to="/contact" className="btn-outline w-full block text-center">Contact us</Link>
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