import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';

function CancellationsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-4 aurora-text">Cancellations</h1>
        <p className="text-gray-600 mb-8">Effective date: 12 November 2025</p>

        <div className="card p-8 space-y-6">
          <p className="text-gray-700">
            Cancel subscriptions at any time to stop future renewals. Your current paid period remains active until it ends.
          </p>

          <p className="text-gray-700">
            Upgrades/downgrades apply from the next billing cycle unless otherwise stated.
          </p>
        </div>

        <div className="mt-8 flex justify-center space-x-6 text-sm">
          <Link to="/refunds" className="text-gray-600 hover:text-purple-600">Refunds</Link>
          <Link to="/cancellations" className="text-purple-600 font-semibold">Cancellations</Link>
          <Link to="/terms" className="text-gray-600 hover:text-purple-600">Terms</Link>
          <Link to="/privacy" className="text-gray-600 hover:text-purple-600">Privacy</Link>
          <Link to="/no-affiliates" className="text-gray-600 hover:text-purple-600">No Affiliate Programs</Link>
          <Link to="/contact" className="text-gray-600 hover:text-purple-600">Contact</Link>
        </div>
      </div>
    </div>
  );
}

export default CancellationsPage;