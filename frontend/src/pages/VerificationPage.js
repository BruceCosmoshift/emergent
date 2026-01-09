import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';

function VerificationPage() {
  const { API_URL, user } = useContext(AuthContext);
  const [verificationType, setVerificationType] = useState('individual');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [error, setError] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  
  // Individual verification
  const [idNumber, setIdNumber] = useState('');
  const [documentText, setDocumentText] = useState('');
  
  // Business verification
  const [cipcNumber, setCipcNumber] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessDocText, setBusinessDocText] = useState('');

  // Check if already verified on load
  useEffect(() => {
    if (user?.age_verified) {
      setIsVerified(true);
      setSuccess(true);
      setVerificationStatus({
        verified: true,
        age_verified: true,
        message: '✅ You are verified!'
      });
    }
  }, [user]);

  const handleIndividualVerification = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('access_token');
      
      // Send as query parameters instead of JSON body
      const params = new URLSearchParams({
        id_number: idNumber,
        document_text: documentText
      });
      
      const response = await fetch(`${API_URL}/api/verification/id-document?${params}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setVerificationStatus({
          verified: data.verified,
          age_verified: data.age_verified,
          message: data.verified && data.age_verified 
            ? '✅ Verification successful! You are now age-verified.' 
            : '⏳ Verification submitted. Pending manual review.'
        });
        
        // Don't reload immediately - show success message
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        setError(data.detail || 'Verification failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Verification error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBusinessVerification = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('access_token');
      
      // Send as query parameters
      const params = new URLSearchParams({
        cipc_number: cipcNumber,
        company_name: companyName,
        document_text: businessDocText
      });
      
      const response = await fetch(`${API_URL}/api/verification/business-document?${params}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        alert(data.verified ? '✅ Business verified!' : '⏳ Verification submitted for review.');
        window.location.reload();
      } else {
        setError(data.detail || 'Verification failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Business verification error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Link to="/dashboard" className="text-purple-600 hover:underline">← Back to Dashboard</Link>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-2 aurora-text">Account Verification</h1>
        <p className="text-gray-600 mb-8">Verify your identity to unlock age-restricted content and build trust</p>

        {success && verificationStatus && (
          <div className={`alert mb-6 ${verificationStatus.verified ? 'alert-success' : 'alert-info'}`}>
            {verificationStatus.message}
          </div>
        )}

        {error && (
          <div className="alert alert-error mb-6">
            {error}
          </div>
        )}

        <div className="card p-8">
          <div className="flex space-x-4 mb-6">
            <button
              onClick={() => setVerificationType('individual')}
              className={`flex-1 py-3 rounded-lg font-semibold ${
                verificationType === 'individual'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Individual ID
            </button>
            <button
              onClick={() => setVerificationType('business')}
              className={`flex-1 py-3 rounded-lg font-semibold ${
                verificationType === 'business'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Business CIPC
            </button>
          </div>

          {verificationType === 'individual' ? (
            <form onSubmit={handleIndividualVerification} className="space-y-6">
              <div>
                <label className="block text-gray-700 font-medium mb-2">South African ID Number</label>
                <input
                  type="text"
                  className="input"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="0000000000000"
                  maxLength="13"
                  required
                  disabled={success}
                />
                <p className="text-sm text-gray-500 mt-1">Your 13-digit South African ID number</p>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">Document Text (for testing)</label>
                <textarea
                  className="input"
                  rows="4"
                  value={documentText}
                  onChange={(e) => setDocumentText(e.target.value)}
                  placeholder="Paste text from your ID document here (include your ID number)..."
                  required
                  disabled={success}
                ></textarea>
                <p className="text-sm text-gray-500 mt-1">In production, you would upload an ID photo</p>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-semibold text-blue-900 mb-2">🔒 Your Privacy</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Your ID is encrypted and stored securely</li>
                  <li>• AI verifies your age automatically</li>
                  <li>• Used only for age-restricted content access</li>
                </ul>
              </div>

              <button type="submit" className="btn-primary w-full" disabled={loading || success}>
                {loading ? 'Verifying...' : success ? '✅ Verified - Reloading...' : 'Submit Verification'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleBusinessVerification} className="space-y-6">
              <div>
                <label className="block text-gray-700 font-medium mb-2">Company Name</label>
                <input
                  type="text"
                  className="input"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Your Business (Pty) Ltd"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">CIPC Registration Number</label>
                <input
                  type="text"
                  className="input"
                  value={cipcNumber}
                  onChange={(e) => setCipcNumber(e.target.value)}
                  placeholder="2021/123456/07"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">CIPC Document Text (for testing)</label>
                <textarea
                  className="input"
                  rows="4"
                  value={businessDocText}
                  onChange={(e) => setBusinessDocText(e.target.value)}
                  placeholder="Paste text from your CIPC registration (include company name and number)..."
                  required
                ></textarea>
                <p className="text-sm text-gray-500 mt-1">In production, you would upload CIPC certificate</p>
              </div>

              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? 'Verifying...' : 'Submit Business Verification'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default VerificationPage;