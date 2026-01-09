"""
Tradepost API Backend Tests
Tests for: Auth, Listings, Moderation, Safety Alerts, Verification
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://tradepost-7.preview.emergentagent.com')

# Test data
TEST_USER_EMAIL = f"test_user_{uuid.uuid4().hex[:8]}@tradepost.com"
TEST_USER_PASSWORD = "TestPass123"
TEST_MODERATOR_EMAIL = "moderator@test.com"
TEST_MODERATOR_PASSWORD = "Password"

class TestHealthCheck:
    """Health check endpoint tests"""
    
    def test_health_endpoint(self):
        """Test API health check"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "timestamp" in data
        print(f"✓ Health check passed: {data}")


class TestUserRegistration:
    """User registration tests"""
    
    def test_register_new_user(self):
        """Test user registration flow"""
        payload = {
            "email": TEST_USER_EMAIL,
            "password": TEST_USER_PASSWORD,
            "profile_type": "individual",
            "full_name": "Test User"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert response.status_code == 201, f"Registration failed: {response.text}"
        data = response.json()
        assert data["success"] == True
        assert "access_token" in data["data"]
        assert "user_id" in data["data"]
        print(f"✓ User registered: {TEST_USER_EMAIL}")
        return data["data"]
    
    def test_register_duplicate_email(self):
        """Test duplicate email registration fails"""
        # First register
        payload = {
            "email": f"dup_{uuid.uuid4().hex[:8]}@test.com",
            "password": TEST_USER_PASSWORD,
            "profile_type": "individual"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert response.status_code == 201
        
        # Try duplicate
        response = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert response.status_code == 400
        print("✓ Duplicate email rejected correctly")


class TestUserLogin:
    """User login tests"""
    
    def test_login_with_valid_credentials(self):
        """Test login with valid credentials"""
        # First register a user
        email = f"login_test_{uuid.uuid4().hex[:8]}@test.com"
        register_payload = {
            "email": email,
            "password": TEST_USER_PASSWORD,
            "profile_type": "individual"
        }
        requests.post(f"{BASE_URL}/api/auth/register", json=register_payload)
        
        # Now login
        login_payload = {"email": email, "password": TEST_USER_PASSWORD}
        response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == email
        print(f"✓ Login successful for: {email}")
        return data
    
    def test_login_with_invalid_credentials(self):
        """Test login with wrong password"""
        payload = {"email": "nonexistent@test.com", "password": "wrongpassword"}
        response = requests.post(f"{BASE_URL}/api/auth/login", json=payload)
        assert response.status_code == 401
        print("✓ Invalid credentials rejected correctly")
    
    def test_moderator_login(self):
        """Test moderator login"""
        payload = {"email": TEST_MODERATOR_EMAIL, "password": TEST_MODERATOR_PASSWORD}
        response = requests.post(f"{BASE_URL}/api/auth/login", json=payload)
        assert response.status_code == 200, f"Moderator login failed: {response.text}"
        data = response.json()
        assert data["user"]["is_moderator"] == True
        print(f"✓ Moderator login successful, is_moderator: {data['user']['is_moderator']}")
        return data


class TestListingsCRUD:
    """Listing CRUD operations tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for tests"""
        email = f"listing_test_{uuid.uuid4().hex[:8]}@test.com"
        register_payload = {
            "email": email,
            "password": TEST_USER_PASSWORD,
            "profile_type": "individual"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=register_payload)
        if response.status_code == 201:
            return response.json()["data"]["access_token"]
        # If registration fails, try login
        login_payload = {"email": email, "password": TEST_USER_PASSWORD}
        response = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
        return response.json()["access_token"]
    
    def test_create_listing(self, auth_token):
        """Test creating a new listing"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        payload = {
            "title": "TEST_iPhone 15 Pro Max",
            "description": "Brand new iPhone 15 Pro Max, sealed in box",
            "category": "electronics",
            "listing_type": "buy_sell",
            "price": 25000,
            "negotiable": True,
            "location": {"town": "Johannesburg", "province": "Gauteng"}
        }
        response = requests.post(f"{BASE_URL}/api/listings", json=payload, headers=headers)
        assert response.status_code == 201, f"Create listing failed: {response.text}"
        data = response.json()
        assert data["success"] == True
        assert "listing_id" in data["data"]
        assert data["data"]["status"] == "pending_review"
        print(f"✓ Listing created with ID: {data['data']['listing_id']}, status: pending_review")
        return data["data"]["listing_id"]
    
    def test_get_public_listings(self):
        """Test getting public listings (only active)"""
        response = requests.get(f"{BASE_URL}/api/listings")
        assert response.status_code == 200
        data = response.json()
        assert "listings" in data
        assert "total" in data
        # All returned listings should be active
        for listing in data["listings"]:
            assert listing["status"] == "active", f"Non-active listing found: {listing['status']}"
        print(f"✓ Public listings fetched: {data['total']} active listings")
    
    def test_get_listing_by_id(self):
        """Test getting a single listing by ID"""
        # First get a listing ID from public listings
        response = requests.get(f"{BASE_URL}/api/listings")
        data = response.json()
        if data["listings"]:
            listing_id = data["listings"][0]["id"]
            response = requests.get(f"{BASE_URL}/api/listings/{listing_id}")
            assert response.status_code == 200
            listing = response.json()
            assert listing["id"] == listing_id
            print(f"✓ Single listing fetched: {listing['title']}")
        else:
            print("⚠ No active listings to test single fetch")
    
    def test_get_my_listings(self, auth_token):
        """Test getting user's own listings"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/listings/my/all", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "listings" in data
        print(f"✓ My listings fetched: {len(data['listings'])} listings")
    
    def test_update_listing(self, auth_token):
        """Test updating a listing"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Create a listing first
        create_payload = {
            "title": "TEST_Update Test Item",
            "description": "Item to be updated",
            "category": "electronics",
            "listing_type": "buy_sell",
            "price": 1000,
            "location": {"town": "Cape Town", "province": "Western Cape"}
        }
        create_response = requests.post(f"{BASE_URL}/api/listings", json=create_payload, headers=headers)
        listing_id = create_response.json()["data"]["listing_id"]
        
        # Update the listing
        update_payload = {
            "title": "TEST_Updated Item Title",
            "price": 1500
        }
        response = requests.put(f"{BASE_URL}/api/listings/{listing_id}", json=update_payload, headers=headers)
        assert response.status_code == 200, f"Update failed: {response.text}"
        print(f"✓ Listing updated: {listing_id}")
        
        # Verify update
        get_response = requests.get(f"{BASE_URL}/api/listings/{listing_id}")
        updated_listing = get_response.json()
        assert updated_listing["title"] == "TEST_Updated Item Title"
        assert updated_listing["price"] == 1500
        print(f"✓ Update verified: title={updated_listing['title']}, price={updated_listing['price']}")
    
    def test_delete_listing(self, auth_token):
        """Test deleting a listing"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Create a listing first
        create_payload = {
            "title": "TEST_Delete Test Item",
            "description": "Item to be deleted",
            "category": "electronics",
            "listing_type": "buy_sell",
            "location": {"town": "Durban", "province": "KwaZulu-Natal"}
        }
        create_response = requests.post(f"{BASE_URL}/api/listings", json=create_payload, headers=headers)
        listing_id = create_response.json()["data"]["listing_id"]
        
        # Delete the listing
        response = requests.delete(f"{BASE_URL}/api/listings/{listing_id}", headers=headers)
        assert response.status_code == 200, f"Delete failed: {response.text}"
        print(f"✓ Listing deleted: {listing_id}")
        
        # Verify deletion
        get_response = requests.get(f"{BASE_URL}/api/listings/{listing_id}")
        assert get_response.status_code == 404
        print("✓ Deletion verified: listing not found")


class TestModerationFlow:
    """Moderation workflow tests"""
    
    @pytest.fixture
    def moderator_token(self):
        """Get moderator auth token"""
        payload = {"email": TEST_MODERATOR_EMAIL, "password": TEST_MODERATOR_PASSWORD}
        response = requests.post(f"{BASE_URL}/api/auth/login", json=payload)
        if response.status_code == 200:
            return response.json()["access_token"]
        pytest.skip("Moderator login failed")
    
    @pytest.fixture
    def user_token(self):
        """Get regular user auth token"""
        email = f"mod_test_{uuid.uuid4().hex[:8]}@test.com"
        register_payload = {
            "email": email,
            "password": TEST_USER_PASSWORD,
            "profile_type": "individual"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=register_payload)
        if response.status_code == 201:
            return response.json()["data"]["access_token"]
        pytest.skip("User registration failed")
    
    def test_get_moderation_queue(self, moderator_token):
        """Test getting moderation queue"""
        headers = {"Authorization": f"Bearer {moderator_token}"}
        response = requests.get(f"{BASE_URL}/api/moderation/queue", headers=headers)
        assert response.status_code == 200, f"Queue fetch failed: {response.text}"
        data = response.json()
        assert "pending_listings" in data
        print(f"✓ Moderation queue fetched: {len(data['pending_listings'])} pending listings")
    
    def test_approve_listing(self, moderator_token, user_token):
        """Test approving a listing"""
        # Create a listing as regular user
        user_headers = {"Authorization": f"Bearer {user_token}"}
        create_payload = {
            "title": "TEST_Approval Test Item",
            "description": "Item to be approved by moderator",
            "category": "electronics",
            "listing_type": "buy_sell",
            "price": 500,
            "location": {"town": "Pretoria", "province": "Gauteng"}
        }
        create_response = requests.post(f"{BASE_URL}/api/listings", json=create_payload, headers=user_headers)
        listing_id = create_response.json()["data"]["listing_id"]
        print(f"✓ Created listing for approval: {listing_id}")
        
        # Approve as moderator
        mod_headers = {"Authorization": f"Bearer {moderator_token}"}
        response = requests.post(f"{BASE_URL}/api/moderation/approve-listing/{listing_id}", headers=mod_headers)
        assert response.status_code == 200, f"Approval failed: {response.text}"
        print(f"✓ Listing approved: {listing_id}")
        
        # Verify listing is now active
        get_response = requests.get(f"{BASE_URL}/api/listings/{listing_id}")
        listing = get_response.json()
        assert listing["status"] == "active"
        print(f"✓ Listing status verified: {listing['status']}")
    
    def test_reject_listing(self, moderator_token, user_token):
        """Test rejecting a listing"""
        # Create a listing as regular user
        user_headers = {"Authorization": f"Bearer {user_token}"}
        create_payload = {
            "title": "TEST_Rejection Test Item",
            "description": "Item to be rejected by moderator",
            "category": "electronics",
            "listing_type": "buy_sell",
            "location": {"town": "Bloemfontein", "province": "Free State"}
        }
        create_response = requests.post(f"{BASE_URL}/api/listings", json=create_payload, headers=user_headers)
        listing_id = create_response.json()["data"]["listing_id"]
        
        # Reject as moderator
        mod_headers = {"Authorization": f"Bearer {moderator_token}"}
        response = requests.post(
            f"{BASE_URL}/api/moderation/reject-listing/{listing_id}?reason=Test%20rejection",
            headers=mod_headers
        )
        assert response.status_code == 200, f"Rejection failed: {response.text}"
        print(f"✓ Listing rejected: {listing_id}")
        
        # Verify listing is rejected
        get_response = requests.get(f"{BASE_URL}/api/listings/{listing_id}")
        listing = get_response.json()
        assert listing["status"] == "rejected"
        print(f"✓ Listing status verified: {listing['status']}")
    
    def test_non_moderator_cannot_access_queue(self, user_token):
        """Test that regular users cannot access moderation queue"""
        headers = {"Authorization": f"Bearer {user_token}"}
        response = requests.get(f"{BASE_URL}/api/moderation/queue", headers=headers)
        assert response.status_code == 403
        print("✓ Non-moderator correctly denied access to queue")


class TestSafetyAlerts:
    """Safety alerts tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for tests"""
        email = f"alert_test_{uuid.uuid4().hex[:8]}@test.com"
        register_payload = {
            "email": email,
            "password": TEST_USER_PASSWORD,
            "profile_type": "individual"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=register_payload)
        if response.status_code == 201:
            return response.json()["data"]["access_token"]
        pytest.skip("User registration failed")
    
    def test_get_safety_alerts(self):
        """Test getting safety alerts (public)"""
        response = requests.get(f"{BASE_URL}/api/safety-alerts")
        assert response.status_code == 200
        data = response.json()
        assert "alerts" in data
        assert "total" in data
        print(f"✓ Safety alerts fetched: {data['total']} alerts")
    
    def test_create_safety_alert(self, auth_token):
        """Test creating a safety alert"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        payload = {
            "alert_type": "fire",
            "title": "TEST_Veld Fire Near Highway",
            "description": "Large veld fire spotted near N1 highway",
            "severity": "high",
            "location": {"town": "Midrand", "province": "Gauteng"},
            "radius_km": 15
        }
        response = requests.post(f"{BASE_URL}/api/safety-alerts", json=payload, headers=headers)
        assert response.status_code == 201, f"Alert creation failed: {response.text}"
        data = response.json()
        assert data["success"] == True
        assert "alert_id" in data["data"]
        print(f"✓ Safety alert created: {data['data']['alert_id']}")
    
    def test_filter_alerts_by_type(self):
        """Test filtering alerts by type"""
        response = requests.get(f"{BASE_URL}/api/safety-alerts?alert_type=fire")
        assert response.status_code == 200
        data = response.json()
        for alert in data["alerts"]:
            assert alert["alert_type"] == "fire"
        print(f"✓ Filtered alerts by type: {len(data['alerts'])} fire alerts")


class TestVerification:
    """Verification endpoint tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for tests"""
        email = f"verify_test_{uuid.uuid4().hex[:8]}@test.com"
        register_payload = {
            "email": email,
            "password": TEST_USER_PASSWORD,
            "profile_type": "individual"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=register_payload)
        if response.status_code == 201:
            return response.json()["data"]["access_token"]
        pytest.skip("User registration failed")
    
    def test_id_verification(self, auth_token):
        """Test ID document verification (MOCKED AI)"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        # Using query params as per the endpoint
        params = {
            "id_number": "9001015009087",
            "document_text": "ID Number: 9001015009087, Name: Test User"
        }
        response = requests.post(f"{BASE_URL}/api/verification/id-document", params=params, headers=headers)
        assert response.status_code == 200, f"Verification failed: {response.text}"
        data = response.json()
        assert "verified" in data
        assert "confidence" in data
        print(f"✓ ID verification result: verified={data['verified']}, confidence={data['confidence']}")
    
    def test_business_verification(self, auth_token):
        """Test business document verification (MOCKED AI)"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        params = {
            "cipc_number": "2021/123456/07",
            "company_name": "Test Company (Pty) Ltd",
            "document_text": "CIPC Registration: 2021/123456/07, Company: Test Company (Pty) Ltd"
        }
        response = requests.post(f"{BASE_URL}/api/verification/business-document", params=params, headers=headers)
        assert response.status_code == 200, f"Business verification failed: {response.text}"
        data = response.json()
        assert "verified" in data
        print(f"✓ Business verification result: verified={data['verified']}")


class TestCategories:
    """Categories endpoint tests"""
    
    def test_get_categories(self):
        """Test getting categories"""
        response = requests.get(f"{BASE_URL}/api/categories")
        assert response.status_code == 200
        data = response.json()
        assert "categories" in data
        assert len(data["categories"]) > 0
        print(f"✓ Categories fetched: {len(data['categories'])} categories")
        for cat in data["categories"]:
            print(f"  - {cat['name']} ({cat['id']})")


class TestProfileUpdate:
    """Profile update tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for tests"""
        email = f"profile_test_{uuid.uuid4().hex[:8]}@test.com"
        register_payload = {
            "email": email,
            "password": TEST_USER_PASSWORD,
            "profile_type": "individual",
            "full_name": "Original Name"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=register_payload)
        if response.status_code == 201:
            return response.json()["data"]["access_token"]
        pytest.skip("User registration failed")
    
    def test_get_profile(self, auth_token):
        """Test getting user profile"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "email" in data
        assert "hashed_password" not in data  # Should not expose password
        print(f"✓ Profile fetched: {data['email']}")
    
    def test_update_profile(self, auth_token):
        """Test updating user profile"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        payload = {
            "full_name": "Updated Name",
            "phone": "+27123456789",
            "bio": "Test bio"
        }
        response = requests.put(f"{BASE_URL}/api/auth/profile", json=payload, headers=headers)
        assert response.status_code == 200, f"Profile update failed: {response.text}"
        print("✓ Profile updated successfully")
        
        # Verify update
        get_response = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        profile = get_response.json()
        assert profile["full_name"] == "Updated Name"
        assert profile["phone"] == "+27123456789"
        print(f"✓ Profile update verified: {profile['full_name']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
