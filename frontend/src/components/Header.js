import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';

function Header() {
  const { user, logout } = useContext(AuthContext);

  return (
    <header className="header">
      <div className="header-content">
        <div className="flex items-center space-x-2">
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-3xl">🌌</span>
            <h1 className="text-2xl font-bold aurora-text">Tradepost</h1>
          </Link>
        </div>
        
        <nav className="hidden md:flex items-center space-x-6">
          <Link to="/browse" className="text-gray-700 hover:text-purple-600 font-medium">
            Browse
          </Link>
          <Link to="/safety-alerts" className="text-gray-700 hover:text-purple-600 font-medium">
            🚨 Safety Alerts
          </Link>
          {user ? (
            <>
              <Link to="/create-listing" className="text-gray-700 hover:text-purple-600 font-medium">
                Post Listing
              </Link>
              <Link to="/dashboard" className="text-gray-700 hover:text-purple-600 font-medium">
                Dashboard
              </Link>
              <button onClick={logout} className="text-gray-700 hover:text-purple-600 font-medium">
                Logout
              </button>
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
  );
}

export default Header;
