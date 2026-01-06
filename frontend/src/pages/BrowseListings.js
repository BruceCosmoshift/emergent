import React, { useState, useEffect, useContext } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../App';

function BrowseListings() {
  const { API_URL } = useContext(AuthContext);
  const [searchParams] = useSearchParams();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchListings();
  }, [selectedCategory, searchQuery]);

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_URL}/api/categories`);
      const data = await response.json();
      setCategories(data.categories);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchListings = async () => {
    setLoading(true);
    try {
      let url = `${API_URL}/api/listings?`;
      if (selectedCategory) url += `category=${selectedCategory}&`;
      if (searchQuery) url += `search=${searchQuery}&`;
      
      const response = await fetch(url);
      const data = await response.json();
      setListings(data.listings || []);
    } catch (error) {
      console.error('Error fetching listings:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center space-x-2">
              <span className="text-3xl">🌌</span>
              <h1 className="text-2xl font-bold aurora-text">Tradepost</h1>
            </Link>
            
            <div className="flex items-center space-x-4">
              <input
                type="text"
                placeholder="Search..."
                className="input max-w-md"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Link to="/create-listing" className="btn-primary">
                Post Listing
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Sidebar - Categories */}
          <aside className="md:col-span-1">
            <div className="card p-4 sticky top-24">
              <h3 className="font-bold text-lg mb-4">Categories</h3>
              <ul className="space-y-2">
                <li>
                  <button
                    onClick={() => setSelectedCategory('')}
                    className={`w-full text-left px-3 py-2 rounded ${
                      !selectedCategory ? 'bg-purple-100 text-purple-700 font-semibold' : 'hover:bg-gray-100'
                    }`}
                  >
                    All Categories
                  </button>
                </li>
                {categories.map(cat => (
                  <li key={cat.id}>
                    <button
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`w-full text-left px-3 py-2 rounded ${
                        selectedCategory === cat.id ? 'bg-purple-100 text-purple-700 font-semibold' : 'hover:bg-gray-100'
                      }`}
                    >
                      {cat.icon} {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Main Content - Listings */}
          <main className="md:col-span-3">
            {loading ? (
              <div className="text-center py-12">
                <div className="spinner mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading listings...</p>
              </div>
            ) : listings.length === 0 ? (
              <div className="text-center py-12 card p-8">
                <div className="text-6xl mb-4">📭</div>
                <h3 className="text-2xl font-bold mb-2">No listings found</h3>
                <p className="text-gray-600">Try adjusting your search or filters</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-6">
                {listings.map(listing => (
                  <Link
                    key={listing.id}
                    to={`/listing/${listing.id}`}
                    className="listing-card"
                  >
                    {listing.images && listing.images.length > 0 ? (
                      <img src={listing.images[0].url} alt={listing.title} />
                    ) : (
                      <div className="w-full h-48 bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center">
                        <span className="text-white text-6xl">📦</span>
                      </div>
                    )}
                    <div className="listing-card-content">
                      <h4 className="font-semibold text-lg mb-2 line-clamp-2">{listing.title}</h4>
                      {listing.price && (
                        <p className="text-2xl font-bold text-purple-600 mb-2">
                          R {listing.price.toLocaleString()}
                        </p>
                      )}
                      <p className="text-gray-600 text-sm">
                        📍 {listing.location?.town || 'Location not specified'}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default BrowseListings;