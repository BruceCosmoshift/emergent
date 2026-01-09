# TRADEPOST - CRITICAL FIXES & IMPROVEMENTS NEEDED

## 🔴 CRITICAL ISSUES (FIX IMMEDIATELY):

### 1. Listings Not Showing in Browse
**Status:** Listings created but not appearing publicly
**Root Cause:** Need to verify listing creation flow and status
**Fix:** 
- Check if listings are being saved to database
- Ensure status is "active" not "draft"
- Verify browse API is fetching correctly

### 2. Registration Tier Selection
**Current:** All registrations default to Free tier
**Needed:** 
- Add tier selection dropdown on registration page
- Options: Free, Starter (R100/mo), Standard (R250/mo), Enterprise (R2000/mo)
- Redirect to payment if paid tier selected

### 3. My Account/Profile Link Missing
**Current:** Profile only accessible via Dashboard sidebar
**Needed:**
- Add "My Account" to header when logged in
- Should be visible on ALL pages
- Dropdown with: Profile, Dashboard, Verification, Logout

### 4. Logged-In Homepage Modifications
**Current:** Shows pricing/signup even when logged in
**Needed:**
- Hide "Get Started" buttons when logged in
- Show "Upgrade" buttons instead
- Or move entire pricing section to dashboard

## 🟡 HIGH PRIORITY:

### 5. Review/Approval System
**Needed:**
- All listings start as "pending_review"
- Admin/moderator approves → "active"
- Show status badge on My Listings
- Public browse only shows "active" listings
- User sees: "Under Review ⏳" badge

### 6. Edit Listing Functionality
**Current:** Can only view/delete listings
**Needed:**
- Edit button on each listing in My Listings
- Edit page (pre-filled form)
- Update API endpoint working
- Changes trigger new review if substantial

### 7. Image Upload Implementation
**Needed:**
**Listings:**
- Different limits per tier (1 for Free, 5 for paid)
- Store in cloud (R2/S3) or base64 in database temporarily
- Show uploaded images in listing detail
- Images also need approval

**Profile:**
- Profile photo upload field
- Crop/resize functionality
- Also needs approval before public display

### 8. Verification Status Indicators
**Needed Everywhere:**
- Badge on profile: "✓ Verified" or "⏳ Pending" or "✗ Unverified"
- On listings: Show owner's verification status
- On safety alerts: Show reporter's verification
- Tooltip explaining what verification means

## 🟢 MEDIUM PRIORITY:

### 9. Safety Alerts Improvements
**Needed:**
- "All Alerts" button to clear filter
- Distance selector dropdown (5km, 10km, 25km, 50km, 100km, custom)
- Map view (Phase 3 - requires maps integration)
- Base location selector (use user's primary location or choose)
- Filter by multiple locations (for businesses with outlets)

### 10. Multiple Locations for Users
**Database:**
- User can have multiple saved locations
- One marked as "primary"
- Business profiles: Multiple outlet locations

**UI:**
- Manage locations in Profile page
- Select primary location
- Choose location when posting listing
- Select base location for safety alert radius

### 11. Image Rules Per Category
**Rules:**
- General items: 1-5 images (tier dependent)
- Vehicles: Minimum 3 images required
- Property: Minimum 4 images required
- Jobs: 0-1 images
- Services: 1-3 images

### 12. Moderation Queue UI
**Admin Dashboard:**
- List of pending listings
- Quick approve/reject buttons
- View listing details
- Rejection reason field
- Pending profile images
- Pending verifications

## 📋 IMPLEMENTATION ORDER:

**Immediate (Today):**
1. Fix listings visibility bug
2. Add My Account to header
3. Add tier selection to registration
4. Add review status system

**Short Term (Next Session):**
5. Edit listing functionality
6. Profile image upload
7. Review status indicators
8. Safety alerts filters

**Medium Term (Phase 3):**
9. Multiple locations
10. Image rules enforcement
11. Full moderation UI
12. Image cloud storage

## 🧪 TESTING CHECKLIST:

### What User Should Test NOW:
1. **Create Listing Test:**
   - Login
   - Create listing with details
   - Upload image (if working)
   - Check if appears in "My Listings" ✓
   - Check if appears in "Browse" (public) ✗ (Bug!)
   - Logout and check Browse again

2. **Registration Flow:**
   - Register new account
   - Check if tier selection exists
   - Verify Free tier is default
   - Check dashboard shows correct tier

3. **Navigation Test:**
   - When logged in, check header
   - Look for "My Account" link
   - Verify Safety Alerts accessible from all pages

4. **Safety Alerts:**
   - Post an alert
   - Try filtering by type
   - Check if "All" button exists
   - Look for distance filter

5. **Verification:**
   - Go to Verification page
   - Submit ID
   - Check for status indicator
   - Verify badge shows on profile

### What User Should NOT Test (Not Implemented):
❌ Payment processing
❌ Subscription changes
❌ Boost purchases
❌ Edit listing (no button yet)
❌ Profile image upload
❌ Multiple locations
❌ Games section
❌ Email notifications

## 💡 NOTES:

- User correctly identified listings created but not showing publicly - this is the #1 bug
- Review/approval system is critical for compliance and safety
- Profile image upload should follow same approval flow as listing images
- Multiple locations feature is important for businesses but can wait for Phase 3
- Safety alerts distance filter is important for usability
