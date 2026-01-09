import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';

function SafetyAlertsPage() {
  const { API_URL, user } = useContext(AuthContext);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [distanceFilter, setDistanceFilter] = useState(50); // km

  useEffect(() => {
    fetchAlerts();
  }, [filterType]);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      let url = `${API_URL}/api/safety-alerts`;
      if (filterType) url += `?alert_type=${filterType}`;
      
      const response = await fetch(url);
      const data = await response.json();
      setAlerts(data.alerts || []);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const alertTypes = [
    { id: 'fire', name: 'Fire / Veld Fire', icon: '🔥', color: 'red' },
    { id: 'breakin', name: 'Break-in / Suspicious', icon: '🚨', color: 'orange' },
    { id: 'accident', name: 'Accident / Hazard', icon: '⚠️', color: 'yellow' },
    { id: 'roadclosure', name: 'Road Closure', icon: '🚧', color: 'blue' }
  ];

  const severityColors = {
    low: 'bg-blue-100 text-blue-800',
    medium: 'bg-yellow-100 text-yellow-800',
    high: 'bg-orange-100 text-orange-800',
    critical: 'bg-red-100 text-red-800'
  };

  const getTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-3xl">🌌</span>
            <h1 className="text-2xl font-bold aurora-text">Tradepost</h1>
          </Link>
          <div className="flex items-center space-x-4">
            <Link to="/browse" className="text-gray-700 hover:text-purple-600">Browse</Link>
            {user ? (
              <>
                <Link to="/dashboard" className="text-gray-700 hover:text-purple-600">Dashboard</Link>
                <button onClick={() => setShowCreateForm(true)} className="btn-primary" data-testid="post-alert-btn">
                  + Post Alert
                </button>
              </>
            ) : (
              <Link to="/login" className="btn-primary">Login to Post</Link>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2 aurora-text">Community Safety Alerts</h2>
          <p className="text-gray-600">Stay informed about safety incidents in your area</p>
        </div>

        {/* Filters */}
        <div className="card p-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h4 className="font-semibold">Filter Alerts:</h4>
            <div className="flex items-center space-x-4">
              <label className="text-sm text-gray-600">Distance:</label>
              <select 
                value={distanceFilter} 
                onChange={(e) => setDistanceFilter(parseInt(e.target.value))}
                className="input py-2 px-3 w-32"
                data-testid="distance-filter"
              >
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
                <option value={25}>25 km</option>
                <option value={50}>50 km</option>
                <option value={100}>100 km</option>
                <option value={0}>All Areas</option>
              </select>
              <button
                onClick={() => setFilterType('')}
                className={`px-4 py-2 rounded-lg font-medium transition ${!filterType ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                data-testid="all-alerts-btn"
              >
                All Types
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {alertTypes.map(type => (
              <button
                key={type.id}
                onClick={() => setFilterType(filterType === type.id ? '' : type.id)}
                className={`card p-4 text-center transition hover:shadow-lg ${filterType === type.id ? 'ring-2 ring-purple-600 bg-purple-50' : ''}`}
                data-testid={`filter-${type.id}`}
              >
                <div className="text-3xl mb-2">{type.icon}</div>
                <div className="font-semibold text-sm">{type.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Alerts List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="spinner mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading alerts...</p>
          </div>
        ) : alerts.length === 0 ? (
          <div className="card p-12 text-center" data-testid="no-alerts">
            <div className="text-6xl mb-4">✅</div>
            <h3 className="text-2xl font-bold mb-2">No active alerts</h3>
            <p className="text-gray-600 mb-6">All clear in your area!</p>
            {user && (
              <button onClick={() => setShowCreateForm(true)} className="btn-primary">
                Report an Incident
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4" data-testid="alerts-list">
            {alerts.map(alert => {
              const alertType = alertTypes.find(t => t.id === alert.alert_type);
              return (
                <div
                  key={alert.id}
                  onClick={() => setSelectedAlert(alert)}
                  className="card p-6 cursor-pointer hover:shadow-xl transition"
                  data-testid={`alert-${alert.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4">
                      <div className="text-4xl">{alertType?.icon || '⚠️'}</div>
                      <div className="flex-1">
                        <div className="flex items-center flex-wrap gap-2 mb-2">
                          <h3 className="text-xl font-bold">{alert.title}</h3>
                          <span className={`badge ${severityColors[alert.severity] || severityColors.medium}`}>
                            {alert.severity || 'medium'}
                          </span>
                          <span className="text-sm text-gray-500">{getTimeAgo(alert.created_at)}</span>
                        </div>
                        <p className="text-gray-700 mb-3 line-clamp-2">{alert.description}</p>
                        <div className="flex items-center flex-wrap gap-4 text-sm text-gray-600">
                          <span>📍 {alert.location?.town || 'Unknown location'}</span>
                          {alert.radius_km && <span>📏 {alert.radius_km} km radius</span>}
                          <span>👁 {alert.view_count || 0} views</span>
                        </div>
                      </div>
                    </div>
                    <button className="text-purple-600 hover:text-purple-800 text-sm font-medium">
                      View Details →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Alert Detail Modal */}
      {selectedAlert && (
        <AlertDetailModal 
          alert={selectedAlert} 
          onClose={() => setSelectedAlert(null)} 
          alertTypes={alertTypes} 
          severityColors={severityColors}
          getTimeAgo={getTimeAgo}
        />
      )}

      {/* Create Alert Modal */}
      {showCreateForm && (
        <CreateAlertModal 
          onClose={() => setShowCreateForm(false)} 
          onSuccess={() => { fetchAlerts(); setShowCreateForm(false); }} 
          API_URL={API_URL}
          alertTypes={alertTypes}
        />
      )}
    </div>
  );
}

function AlertDetailModal({ alert, onClose, alertTypes, severityColors, getTimeAgo }) {
  const alertType = alertTypes.find(t => t.id === alert.alert_type);
  
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" data-testid="alert-detail-modal">
      <div className="card max-w-2xl w-full p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-start space-x-4">
            <div className="text-5xl">{alertType?.icon || '⚠️'}</div>
            <div>
              <div className="flex items-center flex-wrap gap-2 mb-2">
                <h2 className="text-2xl font-bold">{alert.title}</h2>
                <span className={`badge ${severityColors[alert.severity] || severityColors.medium}`}>
                  {alert.severity || 'medium'}
                </span>
              </div>
              <p className="text-gray-600">{alertType?.name || 'Alert'}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-3xl hover:text-gray-600">×</button>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="font-bold text-lg mb-2">Description</h3>
            <p className="text-gray-700 whitespace-pre-wrap">{alert.description}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-1">Location</h4>
              <p className="text-gray-700">📍 {alert.location?.town}, {alert.location?.province}</p>
            </div>
            <div>
              <h4 className="font-semibold mb-1">Affected Radius</h4>
              <p className="text-gray-700">📏 {alert.radius_km || 'N/A'} km</p>
            </div>
            <div>
              <h4 className="font-semibold mb-1">Reported</h4>
              <p className="text-gray-700">🕐 {getTimeAgo(alert.created_at)}</p>
            </div>
            <div>
              <h4 className="font-semibold mb-1">Status</h4>
              <p className="text-gray-700">📊 {alert.status || 'Active'}</p>
            </div>
          </div>

          {alert.location?.lat && alert.location?.lng && (
            <div className="bg-gray-100 rounded-lg p-4 text-center">
              <p className="text-gray-600">Map view coming soon</p>
              <p className="text-sm text-gray-500">Coordinates: {alert.location.lat}, {alert.location.lng}</p>
            </div>
          )}

          <div className="flex space-x-4 pt-4 border-t">
            <button className="btn-primary flex-1">🚗 Get Directions</button>
            <button className="btn-secondary flex-1">📤 Share Alert</button>
            <button onClick={onClose} className="btn-secondary">Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateAlertModal({ onClose, onSuccess, API_URL, alertTypes }) {
  const [formData, setFormData] = useState({
    alert_type: 'fire',
    title: '',
    description: '',
    severity: 'medium',
    location: { town: '', province: 'Gauteng' },
    radius_km: 10
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith('location.')) {
      const field = name.split('.')[1];
      setFormData({ ...formData, location: { ...formData.location, [field]: value } });
    } else {
      setFormData({ ...formData, [name]: name === 'radius_km' ? parseInt(value) : value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_URL}/api/safety-alerts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        alert('✅ Alert posted successfully! Thank you for keeping the community safe.');
        onSuccess();
      } else {
        const data = await response.json();
        setError(data.detail || 'Failed to post alert');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" data-testid="create-alert-modal">
      <div className="card max-w-2xl w-full p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Report Safety Alert</h2>
          <button onClick={onClose} className="text-3xl hover:text-gray-600">×</button>
        </div>

        {error && <div className="alert alert-error mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-gray-700 font-medium mb-2">Alert Type *</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {alertTypes.map(type => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, alert_type: type.id })}
                  className={`p-3 rounded-lg border-2 text-center transition ${
                    formData.alert_type === type.id 
                      ? 'border-purple-600 bg-purple-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-2xl mb-1">{type.icon}</div>
                  <div className="text-xs font-medium">{type.name}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">Title *</label>
            <input
              type="text"
              name="title"
              className="input"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Veld fire near N1 highway"
              required
              maxLength={100}
            />
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">Description *</label>
            <textarea
              name="description"
              className="input"
              rows="4"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the incident, location landmarks, and any safety advice..."
              required
            ></textarea>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">Severity *</label>
              <select name="severity" className="input" value={formData.severity} onChange={handleChange}>
                <option value="low">Low - Minor inconvenience</option>
                <option value="medium">Medium - Use caution</option>
                <option value="high">High - Avoid area</option>
                <option value="critical">Critical - Emergency</option>
              </select>
            </div>
            <div>
              <label className="block text-gray-700 font-medium mb-2">Affected Radius *</label>
              <select name="radius_km" className="input" value={formData.radius_km} onChange={handleChange}>
                <option value={1}>1 km</option>
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
                <option value={25}>25 km</option>
                <option value={50}>50 km</option>
              </select>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">Town/Area *</label>
              <input
                type="text"
                name="location.town"
                className="input"
                value={formData.location.town}
                onChange={handleChange}
                placeholder="e.g., Sandton"
                required
              />
            </div>
            <div>
              <label className="block text-gray-700 font-medium mb-2">Province *</label>
              <select name="location.province" className="input" value={formData.location.province} onChange={handleChange}>
                <option value="Gauteng">Gauteng</option>
                <option value="Western Cape">Western Cape</option>
                <option value="KwaZulu-Natal">KwaZulu-Natal</option>
                <option value="Eastern Cape">Eastern Cape</option>
                <option value="Free State">Free State</option>
                <option value="Limpopo">Limpopo</option>
                <option value="Mpumalanga">Mpumalanga</option>
                <option value="Northern Cape">Northern Cape</option>
                <option value="North West">North West</option>
              </select>
            </div>
          </div>

          <div className="bg-yellow-50 p-4 rounded-lg">
            <p className="text-yellow-800 text-sm">
              ⚠️ Please only report genuine safety incidents. False reports may result in account suspension.
            </p>
          </div>

          <div className="flex space-x-4">
            <button type="submit" className="btn-primary flex-1" disabled={loading} data-testid="submit-alert-btn">
              {loading ? 'Posting...' : '🚨 Post Alert'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SafetyAlertsPage;
