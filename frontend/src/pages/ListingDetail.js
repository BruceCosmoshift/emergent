import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AuthContext } from '../App';

function ListingDetail() {
  const { id } = useParams();
  const { API_URL, user } = useContext(AuthContext);
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchListing();
  }, [id]);

  const fetchListing = async () => {
    try {
      const response = await fetch(`${API_URL}/api/listings/${id}`);
      if (response.ok) {
        const data = await response.json();
        setListing(data);
      }
    } catch (error) {
      console.error('Error fetching listing:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Listing not found</h2>
          <Link to="/browse" className="btn-primary">Back to Browse</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Link to="/browse" className="text-purple-600 hover:underline">← Back to Listings</Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Images */}
          <div>
            {listing.images && listing.images.length > 0 ? (
              <img
                src={listing.images[0].url}
                alt={listing.title}
                className="w-full rounded-lg shadow-lg"
              />
            ) : (
              <div className="w-full h-96 bg-gradient-to-br from-purple-400 to-pink-400 rounded-lg flex items-center justify-center">
                <span className="text-white text-9xl">📦</span>
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            <h1 className="text-4xl font-bold mb-4">{listing.title}</h1>
            
            {listing.price && (
              <p className="text-4xl font-bold text-purple-600 mb-6">
                R {listing.price.toLocaleString()}
              </p>
            )}

            <div className="card p-6 mb-6">
              <h3 className="font-bold text-lg mb-4">Description</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{listing.description}</p>
            </div>

            <div className="card p-6 mb-6">
              <h3 className="font-bold text-lg mb-4">Location</h3>
              <p className="text-gray-700">
                📍 {listing.location?.town}, {listing.location?.province}
              </p>
            </div>

            {user ? (
              <button className="btn-primary w-full">
                💬 Message Seller
              </button>
            ) : (
              <Link to="/login" className="btn-primary w-full block text-center">
                Log in to Contact Seller
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ListingDetail;