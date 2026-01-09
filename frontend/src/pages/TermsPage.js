import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';

function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-4 aurora-text">Terms</h1>
        <p className="text-gray-600 mb-8">Effective date: 12 November 2025</p>

        <div className="card p-8 space-y-6">
          <p className="text-gray-700">
            TradePost provides listing and discovery tools for goods and services. Users are responsible for their listings, accuracy, and lawful use.
          </p>

          <p className="text-gray-700">
            Paid features (tiers, boosts) are digital services delivered within the app.
          </p>

          <p className="text-gray-700">
            Prohibited content and verification requirements apply; non-compliant listings may be removed without refund.
          </p>

          <p className="text-gray-700">
            We may change features or pricing with notice. South African law applies. First contact support@cosmoshift.app for disputes.
          </p>

          <p className="text-gray-700 italic">
            This is a temporary terms summary. Full Terms will be published with the formal site.
          </p>
        </div>

        <div className="mt-8 flex justify-center space-x-6 text-sm">
          <Link to="/refunds" className="text-gray-600 hover:text-purple-600">Refunds</Link>
          <Link to="/cancellations" className="text-gray-600 hover:text-purple-600">Cancellations</Link>
          <Link to="/terms" className="text-purple-600 font-semibold">Terms</Link>
          <Link to="/privacy" className="text-gray-600 hover:text-purple-600">Privacy</Link>
          <Link to="/no-affiliates" className="text-gray-600 hover:text-purple-600">No Affiliate Programs</Link>
          <Link to="/contact" className="text-gray-600 hover:text-purple-600">Contact</Link>
        </div>
      </div>
    </div>
  );
}

export default TermsPage;