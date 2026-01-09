import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';

function RefundsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-4 aurora-text">Refunds</h1>
        <p className="text-gray-600 mb-8">Effective date: 12 November 2025</p>

        <div className="card p-8 space-y-6">
          <div>
            <h3 className="font-bold text-lg mb-2">Refund method and fees</h3>
            <p className="text-gray-700">
              When a refund is not due to our error (e.g., a duplicate payment chosen to be refunded), the refund will be for the amount received less any non-recoverable provider or bank charges. When a refund is due to our fault (e.g., activation failure or service failure), we will refund the full amount.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-lg mb-2">Digital services</h3>
            <p className="text-gray-700">
              Digital services are non-refundable once activated.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-lg mb-2">Duplicate payments</h3>
            <p className="text-gray-700">
              If you accidentally pay twice for the same service period and the extra payment remains unused, you may choose a refund to the original payment method or to keep it as credit for the next period. This option is available while the payment provider still allows a refund for that transaction (card-scheme/processor rules apply). If the provider no longer permits a refund, we will apply the amount as account credit.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-lg mb-2">Failed activations</h3>
            <p className="text-gray-700">
              If a paid digital feature does not activate or materially fails and we cannot fix it within 3 business days of your report, we will refund the unused value.
            </p>
          </div>

          <div>
            <p className="text-gray-700">
              All refunds are processed in ZAR to the original payment method.
            </p>
          </div>
        </div>

        <div className="mt-8 flex justify-center space-x-6 text-sm">
          <Link to="/refunds" className="text-purple-600 font-semibold">Refunds</Link>
          <Link to="/cancellations" className="text-gray-600 hover:text-purple-600">Cancellations</Link>
          <Link to="/terms" className="text-gray-600 hover:text-purple-600">Terms</Link>
          <Link to="/privacy" className="text-gray-600 hover:text-purple-600">Privacy</Link>
          <Link to="/no-affiliates" className="text-gray-600 hover:text-purple-600">No Affiliate Programs</Link>
          <Link to="/contact" className="text-gray-600 hover:text-purple-600">Contact</Link>
        </div>
      </div>
    </div>
  );
}

export default RefundsPage;