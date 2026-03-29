import requests
import sys
import json
from datetime import datetime

class BioLinkAPITester:
    def __init__(self, base_url="https://dashboard-forge-33.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()  # Use session to maintain cookies
        self.tests_run = 0
        self.tests_passed = 0
        self.user_id = None
        self.created_link_id = None
        self.created_social_id = None
        self.created_page_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test API health check"""
        return self.run_test("API Health Check", "GET", "api/", 200)

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "api/auth/login",
            200,
            data={"email": "admin@biolink.io", "password": "Admin123!"}
        )
        if success and 'id' in response:
            self.user_id = response['id']
            print(f"   Logged in as user ID: {self.user_id}")
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        return self.run_test("Get Current User", "GET", "api/auth/me", 200)

    def test_register_new_user(self):
        """Test user registration"""
        timestamp = datetime.now().strftime("%H%M%S")
        return self.run_test(
            "Register New User",
            "POST",
            "api/auth/register",
            200,
            data={
                "email": f"test{timestamp}@example.com",
                "password": "TestPass123!",
                "name": "Test User",
                "username": f"testuser{timestamp}"
            }
        )

    def test_get_links(self):
        """Test getting user links"""
        return self.run_test("Get Links", "GET", "api/links", 200)

    def test_create_link(self):
        """Test creating a new link"""
        success, response = self.run_test(
            "Create Link",
            "POST",
            "api/links",
            200,
            data={
                "title": "Test Link",
                "url": "https://example.com",
                "icon": "link",
                "enabled": True,
                "order": 0
            }
        )
        if success and 'id' in response:
            self.created_link_id = response['id']
            print(f"   Created link ID: {self.created_link_id}")
            return True
        return False

    def test_update_link(self):
        """Test updating a link"""
        if not self.created_link_id:
            print("❌ No link ID available for update test")
            return False
        
        return self.run_test(
            "Update Link",
            "PUT",
            f"api/links/{self.created_link_id}",
            200,
            data={"title": "Updated Test Link"}
        )

    def test_delete_link(self):
        """Test deleting a link"""
        if not self.created_link_id:
            print("❌ No link ID available for delete test")
            return False
        
        return self.run_test(
            "Delete Link",
            "DELETE",
            f"api/links/{self.created_link_id}",
            200
        )

    def test_get_socials(self):
        """Test getting user socials"""
        return self.run_test("Get Socials", "GET", "api/socials", 200)

    def test_create_social(self):
        """Test creating a social link"""
        success, response = self.run_test(
            "Create Social",
            "POST",
            "api/socials",
            200,
            data={
                "platform": "twitter",
                "username": "testuser",
                "url": "https://twitter.com/testuser",
                "enabled": True
            }
        )
        if success and 'id' in response:
            self.created_social_id = response['id']
            print(f"   Created social ID: {self.created_social_id}")
            return True
        return False

    def test_delete_social(self):
        """Test deleting a social link"""
        if not self.created_social_id:
            print("❌ No social ID available for delete test")
            return False
        
        return self.run_test(
            "Delete Social",
            "DELETE",
            f"api/socials/{self.created_social_id}",
            200
        )

    def test_get_pages(self):
        """Test getting user pages"""
        return self.run_test("Get Pages", "GET", "api/pages", 200)

    def test_create_page(self):
        """Test creating a page"""
        success, response = self.run_test(
            "Create Page",
            "POST",
            "api/pages",
            200,
            data={
                "title": "Test Page",
                "slug": "test-page",
                "content": "This is a test page content",
                "enabled": True
            }
        )
        if success and 'id' in response:
            self.created_page_id = response['id']
            print(f"   Created page ID: {self.created_page_id}")
            return True
        return False

    def test_delete_page(self):
        """Test deleting a page"""
        if not self.created_page_id:
            print("❌ No page ID available for delete test")
            return False
        
        return self.run_test(
            "Delete Page",
            "DELETE",
            f"api/pages/{self.created_page_id}",
            200
        )

    def test_get_templates(self):
        """Test getting templates"""
        return self.run_test("Get Templates", "GET", "api/templates", 200)

    def test_get_badges(self):
        """Test getting badges"""
        return self.run_test("Get Badges", "GET", "api/badges", 200)

    def test_get_inventory(self):
        """Test getting inventory"""
        return self.run_test("Get Inventory", "GET", "api/inventory", 200)

    def test_get_analytics(self):
        """Test getting analytics"""
        return self.run_test("Get Analytics", "GET", "api/analytics", 200)

    def test_update_profile(self):
        """Test updating user profile"""
        return self.run_test(
            "Update Profile",
            "PUT",
            "api/profile",
            200,
            data={
                "name": "Updated Admin",
                "bio": "Updated bio for testing"
            }
        )

    def test_links_reorder(self):
        """Test link reordering endpoint"""
        # First create a couple of links to reorder
        link1_success, link1_response = self.run_test(
            "Create Link 1 for Reorder",
            "POST",
            "api/links",
            200,
            data={
                "title": "First Link",
                "url": "https://first.com",
                "icon": "link",
                "enabled": True,
                "order": 0
            }
        )
        
        link2_success, link2_response = self.run_test(
            "Create Link 2 for Reorder",
            "POST", 
            "api/links",
            200,
            data={
                "title": "Second Link",
                "url": "https://second.com",
                "icon": "link",
                "enabled": True,
                "order": 1
            }
        )
        
        if not (link1_success and link2_success):
            print("❌ Failed to create links for reorder test")
            return False
            
        link1_id = link1_response.get('id')
        link2_id = link2_response.get('id')
        
        # Test reordering - swap the order
        success, response = self.run_test(
            "Reorder Links",
            "POST",
            "api/links/reorder",
            200,
            data={"link_ids": [link2_id, link1_id]}  # Reverse order
        )
        
        # Clean up - delete the test links
        if link1_id:
            self.run_test("Delete Link 1", "DELETE", f"api/links/{link1_id}", 200)
        if link2_id:
            self.run_test("Delete Link 2", "DELETE", f"api/links/{link2_id}", 200)
            
        return success

    def test_avatar_upload_endpoint(self):
        """Test avatar upload endpoint structure (without actual file)"""
        # Test the endpoint exists and returns proper error for missing file
        success, response = self.run_test(
            "Avatar Upload Endpoint Check",
            "POST",
            "api/upload/avatar",
            422,  # Expect 422 for missing file
            data={}
        )
        # 422 is expected since we're not sending a file
        return success

    def test_google_oauth_endpoint(self):
        """Test Google OAuth session endpoint structure"""
        # Test the endpoint exists and returns proper error for missing session_id
        success, response = self.run_test(
            "Google OAuth Endpoint Check",
            "POST",
            "api/auth/google/session",
            400,  # Expect 400 for missing session_id
            data={}
        )
        # 400 is expected since we're not sending session_id
        return success

    def test_logout(self):
        """Test user logout"""
        return self.run_test("Logout", "POST", "api/auth/logout", 200)

def main():
    print("🚀 Starting BioLink Dashboard API Tests")
    print("=" * 50)
    
    tester = BioLinkAPITester()
    
    # Test sequence
    tests = [
        tester.test_health_check,
        tester.test_admin_login,
        tester.test_get_current_user,
        tester.test_register_new_user,
        tester.test_get_links,
        tester.test_create_link,
        tester.test_update_link,
        tester.test_links_reorder,  # New test for link reordering
        tester.test_get_socials,
        tester.test_create_social,
        tester.test_get_pages,
        tester.test_create_page,
        tester.test_get_templates,
        tester.test_get_badges,
        tester.test_get_inventory,
        tester.test_get_analytics,
        tester.test_update_profile,
        tester.test_avatar_upload_endpoint,  # New test for avatar upload
        tester.test_google_oauth_endpoint,   # New test for Google OAuth
        tester.test_delete_link,
        tester.test_delete_social,
        tester.test_delete_page,
        tester.test_logout,
    ]
    
    # Run all tests
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())