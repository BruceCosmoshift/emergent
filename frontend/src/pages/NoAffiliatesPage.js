import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';

function NoAffiliatesPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-4 aurora-text">No-Affiliates</h1>
        <p className="text-gray-600 mb-8">Effective date: 12 November 2025</p>

        <div className="card p-8">
          <p className="text-gray-700">
            TradePost does not operate any affiliate marketing or commission program. We do not pay third parties for referrals, tracked links, or coupon-based commissions.
          </p>
        </div>

        <div className="mt-8 flex justify-center space-x-6 text-sm">
          <Link to="/refunds" className="text-gray-600 hover:text-purple-600">Refunds</Link>
          <Link to="/cancellations" className="text-gray-600 hover:text-purple-600">Cancellations</Link>
          <Link to="/terms" className="text-gray-600 hover:text-purple-600">Terms</Link>
          <Link to="/privacy" className="text-gray-600 hover:text-purple-600">Privacy</Link>
          <Link to="/no-affiliates" className="text-purple-600 font-semibold">No Affiliate Programs</Link>
          <Link to="/contact" className="text-gray-600 hover:text-purple-600">Contact</Link>
        </div>
      </div>
    </div>
  );
}

export default NoAffiliatesPage;