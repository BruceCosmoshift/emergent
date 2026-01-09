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
    { id: 'breakin', name: 'Break-in / Suspicious Activity', icon: '🚨', color: 'orange' },
    { id: 'accident', name: 'Accident / Hazard', icon: '⚠️', color: 'yellow' },
    { id: 'roadclosure', name: 'Road Closure', icon: '🚧', color: 'blue' }
  ];

  const severityColors = {
    low: 'bg-blue-100 text-blue-800',
    medium: 'bg-yellow-100 text-yellow-800',
    high: 'bg-orange-100 text-orange-800',
    critical: 'bg-red-100 text-red-800'
  };

  if (selectedAlert) {
    return <AlertDetailView alert={selectedAlert} onClose={() => setSelectedAlert(null)} alertTypes={alertTypes} severityColors={severityColors} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-3xl">🌌</span>
            <h1 className="text-2xl font-bold aurora-text">Tradepost</h1>
          </Link>
          {user && (
            <button onClick={() => setShowCreateForm(true)} className="btn-primary">
              + Post Alert
            </button>
          )}
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2 aurora-text">Community Safety Alerts</h2>
          <p className="text-gray-600">Stay informed about safety incidents in your area</p>
        </div>

        <div className="mb-4">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-semibold">Filter by Type:</h4>
            <button
              onClick={() => setFilterType('')}
              className={`px-4 py-2 rounded-lg font-medium ${!filterType ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
            >
              All Alerts
            </button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {alertTypes.map(type => (
              <button
                key={type.id}
                onClick={() => setFilterType(filterType === type.id ? '' : type.id)}
                className={`card p-4 text-center transition ${filterType === type.id ? 'ring-2 ring-purple-600' : ''}`}
              >
                <div className="text-3xl mb-2">{type.icon}</div>
                <div className="font-semibold text-sm">{type.name}</div>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="spinner mx-auto"></div>
          </div>
        ) : alerts.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="text-6xl mb-4">✅</div>
            <h3 className="text-2xl font-bold mb-2">No active alerts</h3>
            <p className="text-gray-600">All clear in your area!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map(alert => {
              const alertType = alertTypes.find(t => t.id === alert.alert_type);
              return (
                <div
                  key={alert.id}
                  onClick={() => setSelectedAlert(alert)}
                  className="card p-6 cursor-pointer hover:shadow-xl transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4">
                      <div className="text-4xl">{alertType?.icon || '⚠️'}</div>
                      <div>
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className="text-xl font-bold">{alert.title}</h3>
                          <span className={`badge ${severityColors[alert.severity]}`}>
                            {alert.severity}
                          </span>
                        </div>
                        <p className="text-gray-700 mb-3">{alert.description}</p>
                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <span>📍 {alert.location?.town}</span>
                          <span>👁 {alert.view_count} views</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showCreateForm && <CreateAlertModal onClose={() => setShowCreateForm(false)} onSuccess={fetchAlerts} />}
    </div>
  );
}

function AlertDetailView({ alert, onClose, alertTypes, severityColors }) {
  const alertType = alertTypes.find(t => t.id === alert.alert_type);
  
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <button onClick={onClose} className="text-purple-600 hover:underline">← Back to Alerts</button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="card p-8">
          <div className="flex items-start space-x-4 mb-6">
            <div className="text-6xl">{alertType?.icon || '⚠️'}</div>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-4">
                <h1 className="text-3xl font-bold">{alert.title}</h1>
                <span className={`badge ${severityColors[alert.severity]}`}>
                  {alert.severity}
                </span>
              </div>
              <div className="flex items-center space-x-4 text-gray-600 mb-6">
                <span>📍 {alert.location?.town}, {alert.location?.province}</span>
                <span>📏 {alert.radius_km} km radius</span>
              </div>
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="font-bold text-lg mb-3">Details</h3>
            <p className="text-gray-700 whitespace-pre-wrap">{alert.description}</p>
          </div>

          <div className="border-t mt-6 pt-6">
            <p className="text-sm text-gray-600">Posted: {new Date(alert.created_at).toLocaleString()}</p>
            <p className="text-sm text-gray-600">Status: {alert.status}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateAlertModal({ onClose, onSuccess }) {
  const { API_URL } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    alert_type: 'fire',
    title: '',
    description: '',
    severity: 'medium',
    location: { town: '', province: 'Gauteng' },
    radius_km: 10
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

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
        alert('✅ Alert posted successfully!');
        onSuccess();
        onClose();
      }
    } catch (error) {
      alert('Error posting alert');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="card max-w-2xl w-full p-8 my-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <h2 className="text-2xl font-bold">Post Safety Alert</h2>
            <button type="submit" form="alert-form" className="btn-primary" disabled={loading}>
              {loading ? 'Posting...' : 'Post Alert'}
            </button>
          </div>
          <button onClick={onClose} className="text-2xl hover:text-gray-600">×</button>
        </div>

        <form id="alert-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-medium mb-2">Alert Type</label>
            <select className="input" value={formData.alert_type} onChange={(e) => setFormData({...formData, alert_type: e.target.value})}>
              <option value="fire">🔥 Fire / Veld Fire</option>
              <option value="breakin">🚨 Break-in / Suspicious Activity</option>
              <option value="accident">⚠️ Accident / Hazard</option>
              <option value="roadclosure">🚧 Road Closure</option>
            </select>
          </div>

          <div>
            <label className="block font-medium mb-2">Title</label>
            <input type="text" className="input" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} required />
          </div>

          <div>
            <label className="block font-medium mb-2">Description</label>
            <textarea className="input" rows="4" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} required></textarea>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium mb-2">Severity</label>
              <select className="input" value={formData.severity} onChange={(e) => setFormData({...formData, severity: e.target.value})}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-2">Town/City</label>
              <input type="text" className="input" value={formData.location.town} onChange={(e) => setFormData({...formData, location: {...formData.location, town: e.target.value}})} required />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-2">Province</label>
            <select className="input" value={formData.location.province} onChange={(e) => setFormData({...formData, location: {...formData.location, province: e.target.value}})}>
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
        </form>
      </div>
    </div>
  );
}

export default SafetyAlertsPage;