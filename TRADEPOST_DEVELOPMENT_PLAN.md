# TRADEPOST MVP - DEVELOPMENT PLAN

## 🎯 PROJECT OVERVIEW

**Platform Type:** Classifieds/Listings Platform (like Gumtree/OLX)
**Tech Stack:** React + FastAPI + MongoDB
**Timeline:** 2-3 weeks for MVP
**Deployment:** PWA in Emergent, then export to Cloudflare Pages

---

## ⚠️ IMPORTANT CLARIFICATIONS

### **Business Model:**
- Tradepost is a **listings platform** that connects buyers and sellers
- We DO NOT process payments for goods/services being sold
- We ONLY process:
  - Subscription payments (tier upgrades)
  - Boost purchases
  - Top-up purchases
- Users handle all product transactions themselves (cash, EFT, etc.)
- This means: **No escrow, no shipping integration, simplified legal liability**

### **Platform Revenue:**
- Monthly subscriptions (Starter, Standard, Enterprise tiers)
- One-time boost purchases (listing & business boosts)
- One-time top-up purchases (extra listing credits)

---

## 📅 PHASE 1: CORE MARKETPLACE (Week 1 - Days 1-7)

### Backend Development:

#### 1.1 Database Models
- **Users Collection:**
  - Authentication (email, hashed password, JWT tokens)
  - Profile type (guest, individual, business)
  - Tier (free, starter, standard, enterprise)
  - Verification status (unverified, pending, verified, rejected)
  - Credits bank (listing credits, boost credits)
  - Subscription details (plan, billing date, status, grace period)
  - Profile info (name, phone, location, bio, avatar)
  - Age verification (DOB, ID number encrypted, verification date)
  - Business info (company name, CIPC number, registration docs)
  - Timestamps (created, updated, last login)

- **Listings Collection:**
  - Basic info (title, description, category, subcategory, type)
  - Pricing (price, negotiable flag, currency)
  - Location (address, lat/lng, town, province)
  - Media (images array - 1-5 based on tier)
  - Status (draft, active, paused, sold, expired, removed)
  - Boost status (active boosts, boost expiry)
  - Age-restricted flag
  - Owner reference (user ID)
  - Stats (views, favorites, reports)
  - Timestamps (created, updated, expires)

- **Messages Collection:**
  - Conversation thread ID
  - Participants (sender, recipient)
  - Message content (text, moderation status)
  - Related listing ID
  - Read status
  - AI moderation flags
  - Timestamps

- **Transactions Collection:**
  - Transaction ID, type (subscription, boost, topup)
  - User ID
  - Payment gateway (payfast, paystack, paypal)
  - Gateway transaction ID
  - Amount, currency
  - Status (pending, success, failed, refunded)
  - Product details (tier name, boost type, quantity)
  - Credits issued
  - Timestamps

- **SafetyAlerts Collection:**
  - Alert type (fire, breakin, accident, roadclosure)
  - Title, description
  - Location (address, lat/lng, radius in km)
  - User customizable radius (default 10km)
  - Severity (low, medium, high, critical)
  - Reporter (user ID, verified status)
  - Status (active, resolved, archived, flagged)
  - Media (images/videos)
  - Timestamps

#### 1.2 Authentication API Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Refresh JWT token
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update profile
- `POST /api/auth/verify-email` - Email verification
- `POST /api/auth/reset-password` - Password reset

#### 1.3 Listings API Endpoints
- `POST /api/listings` - Create new listing
- `GET /api/listings` - Get all listings (with filters)
- `GET /api/listings/{id}` - Get single listing
- `PUT /api/listings/{id}` - Update listing
- `DELETE /api/listings/{id}` - Delete listing
- `GET /api/listings/my-listings` - Get user's listings
- `POST /api/listings/{id}/images` - Upload images
- `GET /api/categories` - Get all categories

#### 1.4 Search & Filter API
- `GET /api/search` - Advanced search with filters
  - Query params: category, location, radius, price range, type
  - Geolocation filtering (within X km)
  - Sort by: date, price, relevance, boost level

### Frontend Development:

#### 1.5 Core Pages
- **Landing Page:**
  - Aurora theme (purple/rainbow gradient background)
  - Hero section
  - Search bar
  - Category quick links
  - Featured listings

- **Authentication Pages:**
  - Register (guest, individual, business)
  - Login
  - Password reset
  - Email verification

- **Browse Listings:**
  - Grid/list view toggle
  - Category sidebar
  - Search bar with filters
  - Location filter (town + radius slider)
  - Price range filter
  - Pagination
  - Listing cards with images

- **Single Listing View:**
  - Image gallery (1-5 images)
  - Title, description, price
  - Seller info (name, verified badge)
  - Contact options (message seller, phone if public)
  - Location map (OpenStreetMap)
  - Related listings

- **Create/Edit Listing:**
  - Category selection
  - Title, description fields
  - Price input
  - Location picker
  - Image upload (1-5 based on tier)
  - Age-restricted toggle (verified users only)
  - Preview before publish

- **User Dashboard:**
  - My Listings (active, draft, expired)
  - Messages inbox
  - Profile info
  - Credits bank display
  - Subscription info
  - Quick actions (post listing, buy credits)

#### 1.6 Navigation & Layout
- **Header:**
  - Logo (cosmos flower concept)
  - Search bar
  - Location selector
  - User menu (login/profile)
  - Post Listing button

- **Footer:**
  - About, Contact, Terms, Privacy
  - Social media links
  - Copyright

- **Mobile Navigation:**
  - Bottom tab bar
  - Hamburger menu
  - Responsive design

---

## 📅 PHASE 2: VERIFICATION & SAFETY (Week 2 - Days 8-14)

### Backend Development:

#### 2.1 Verification System
- **Verification Collection:**
  - User ID
  - Verification type (individual_id, business_cipc)
  - Documents (encrypted storage)
  - AI analysis results (confidence, flags, extracted data)
  - Moderator notes
  - Status (pending, approved, rejected)
  - Timestamps

#### 2.2 Verification API Endpoints
- `POST /api/verification/submit-id` - Submit ID document
- `POST /api/verification/submit-business` - Submit CIPC docs
- `GET /api/verification/status` - Check verification status
- `POST /api/verification/ai-verify` - AI verification (internal)

#### 2.3 AI Integration (Using Emergent LLM Key)
- **ID Document Verification:**
  - OCR text extraction
  - Age calculation from ID number
  - Photo quality check
  - Selfie match (if provided)
  - Output: verified/rejected with confidence score

- **Business Document Verification:**
  - CIPC registration number extraction
  - Company name matching
  - Format validation
  - Output: verified/pending_moderator/rejected

- **Content Moderation:**
  - Foul language detection
  - Inappropriate content flagging
  - Spam detection
  - Output: allow/review/block

#### 2.4 Moderation API Endpoints
- `GET /api/moderation/queue` - Get pending items for moderators
- `POST /api/moderation/approve/{item_id}` - Approve item
- `POST /api/moderation/reject/{item_id}` - Reject item
- `GET /api/moderation/stats` - Moderation statistics
- `POST /api/listings/{id}/report` - Report listing
- `POST /api/users/{id}/report` - Report user

### Frontend Development:

#### 2.5 Verification Pages
- **ID Verification:**
  - Document upload interface
  - Selfie capture
  - Instructions & tips
  - Progress indicator
  - Status display

- **Business Verification:**
  - CIPC document upload
  - Company info form
  - Registration number input
  - Supporting docs upload

- **Verification Status:**
  - Pending indicator
  - Approved badge display
  - Rejection reasons
  - Retry option

#### 2.6 Moderator Dashboard
- **Queue Management:**
  - Pending verifications list
  - Pending listings/messages
  - Reported items
  - AI confidence scores
  - Quick approve/reject buttons

- **User Management:**
  - User search
  - Ban/suspend controls
  - View history
  - Notes section

- **Analytics:**
  - Verification stats
  - Content moderation stats
  - AI accuracy metrics

#### 2.7 Safety Alerts
- **Community Alerts Page:**
  - Map view with alert markers
  - List view with filters
  - Alert type icons (🔥🚨⚠️)
  - Radius visualization

- **Post Alert:**
  - Alert type selection
  - Location picker
  - Radius slider (default 10km, user customizable)
  - Description
  - Media upload
  - Severity level

- **Alert Details:**
  - Full description
  - Location map
  - Radius circle
  - Reporter info (verified badge)
  - Status (active/resolved)
  - Comments/updates

---

## 📅 PHASE 3: SPECIAL FEATURES & MONETIZATION (Week 2-3 - Days 15-21)

### Backend Development:

#### 3.1 Payment Integration

- **PayFast Integration:**
  - Subscription setup (recurring)
  - Once-off payments (boosts, top-ups)
  - ITN webhook handler
  - Signature verification
  - Idempotency checks

- **PayStack Integration:**
  - Same features as PayFast
  - Webhook handler
  - Event verification

#### 3.2 Subscription Management API
- `POST /api/subscriptions/upgrade` - Upgrade tier
- `POST /api/subscriptions/downgrade` - Downgrade tier
- `POST /api/subscriptions/cancel` - Cancel subscription
- `GET /api/subscriptions/status` - Get subscription status
- `POST /api/subscriptions/payment-methods` - Save payment method
- `GET /api/subscriptions/invoices` - Get billing history

#### 3.3 Boost System API
- `POST /api/boosts/purchase` - Purchase boost bundle
- `POST /api/boosts/activate` - Activate boost on listing
- `GET /api/boosts/available-slots` - Check slot availability
- `POST /api/boosts/schedule` - Schedule boost activation
- `GET /api/boosts/bank` - Get user's boost credits

#### 3.4 Top-ups API
- `POST /api/topups/purchase` - Purchase top-up
- `GET /api/topups/balance` - Get listing credits balance

#### 3.5 AI Assistant API
- `POST /api/assistant/search-help` - Get AI search suggestions
- `POST /api/assistant/chat` - Chat with AI assistant

### Frontend Development:

#### 3.6 Subscription Pages
- **Pricing Page:**
  - Tier comparison table
  - Feature highlights
  - Choose plan buttons
  - Current tier indicator

- **Checkout:**
  - PayFast/PayStack payment form
  - Order summary
  - Saved payment methods
  - Terms acceptance

- **Subscription Management:**
  - Current plan display
  - Usage stats (listings used/remaining)
  - Upgrade/downgrade options
  - Cancel option
  - Grace period warning (if in grace)
  - Billing history

#### 3.7 Boost Management
- **Boost Purchase:**
  - Boost type selection (listing/business)
  - Bundle options (x20)
  - Pricing display
  - Checkout

- **Boost Activation:**
  - Available slots indicator
  - Schedule calendar
  - Listing selector (for listing boosts)
  - Duration display
  - Confirmation

- **Boost Bank:**
  - Credits display
  - Active boosts list
  - Scheduled boosts
  - Purchase more button

#### 3.8 Kids Games Section
- **Games Hub:**
  - 3 game cards
  - Play buttons
  - High scores (optional)

- **Game 1: CosmoCrown**
  - Talking character interface
  - Tap to interact
  - Voice responses (text-to-speech)
  - Simple animations
  - Child-friendly colors

- **Game 2 & 3: TBD**
  - Simple educational games
  - No violence/ads
  - Bright, engaging UI

#### 3.9 AI Assistant
- **Search Helper:**
  - Chat interface
  - Smart suggestions
  - Natural language queries
  - "No results? Try searching wider" prompts

- **Floating Chat Button:**
  - Always accessible
  - Minimizable
  - Notification badge

---

## 📅 PHASE 4: POLISH & TESTING (Week 3+ - Days 22-28)

### 4.1 Legal Compliance
- **Terms & Conditions:**
  - Full T&C document
  - User agreement on signup
  - Age-restricted content policy
  - Platform liability limits (we don't handle transactions)

- **Privacy Policy:**
  - POPIA compliance
  - Data collection disclosure
  - ID storage encryption
  - User rights (access, deletion)

- **Cookie Policy:**
  - Cookie consent banner
  - Preferences

### 4.2 Admin Analytics
- **Dashboard:**
  - User growth charts
  - Listing activity
  - Revenue tracking
  - Subscription conversions
  - AI usage & costs
  - Payment transactions

- **Reports:**
  - Financial reports
  - User activity reports
  - Moderation reports
  - AI accuracy reports

### 4.3 Email System
- **Automated Emails:**
  - Welcome email
  - Verification success/failure
  - Subscription reminder (3 days before billing)
  - Payment success/failure
  - Grace period warning
  - Downgrade notification
  - New message notification
  - Alert notifications

### 4.4 Testing Checklist
- [ ] All user flows (guest, free, paid, enterprise)
- [ ] Payment processing (PayFast, PayStack)
- [ ] Verification system (ID, Business)
- [ ] Content moderation
- [ ] Messaging system
- [ ] Boost activation
- [ ] Subscription upgrades/downgrades
- [ ] Grace period handling
- [ ] Credit usage priority (tier credits first, then top-ups)
- [ ] Age-restricted content enforcement
- [ ] Safety alerts posting & viewing
- [ ] Location-based search
- [ ] Mobile responsiveness
- [ ] PWA functionality

### 4.5 Performance Optimization
- [ ] Image compression & lazy loading
- [ ] API response caching
- [ ] Database indexing
- [ ] Frontend code splitting
- [ ] PWA manifest & service worker

### 4.6 Security Audit
- [ ] JWT token security
- [ ] Password hashing (bcrypt)
- [ ] ID document encryption
- [ ] SQL injection prevention (MongoDB queries)
- [ ] XSS prevention
- [ ] CSRF protection
- [ ] Rate limiting
- [ ] Webhook signature verification

---

## 🚀 DEPLOYMENT PREPARATION

### Emergent Deployment (Testing)
- [ ] Environment variables configured
- [ ] Database migrations run
- [ ] Supervisor configured for services
- [ ] Testing with real PayFast/PayStack sandbox

### Cloudflare Export (Production)
- [ ] Code export guide
- [ ] Cloudflare Pages setup instructions
- [ ] Cloudflare Workers setup
- [ ] D1 database migration
- [ ] R2 storage setup for images
- [ ] Domain configuration (tradepost.cosmoshift.app)
- [ ] Environment variables transfer
- [ ] PayFast/PayStack live credentials

---

## 📊 SUCCESS METRICS

### Development Metrics:
- [ ] All 4 tiers functional
- [ ] All payment flows working
- [ ] AI verification >80% accuracy
- [ ] Content moderation <5% false positives
- [ ] Page load time <3 seconds
- [ ] Mobile responsive on all screens

### Business Metrics (Post-Launch):
- User registrations
- Paid conversions
- Listing activity
- Boost purchases
- Payment success rate
- User retention

---

## 🔑 KEY REMINDERS

1. **No Transaction Processing:** We don't handle product payments, users do it themselves
2. **Universal Key:** Need balance for AI features (verification, moderation, assistant)
3. **PayFast Primary:** Main payment gateway for SA users
4. **OpenStreetMap Only:** Google Maps in v2/3 after cashflow grows
5. **Credits Priority:** Use tier credits first (expire), then top-ups (never expire)
6. **Grace Period:** 7 days with full access, then downgrade
7. **3-Day Warning:** Email before subscription billing
8. **Boost Slots:** Only activate when slots available
9. **Age Restriction:** Verified users only see adult content
10. **Aurora Theme:** Purple/rainbow gradient colors throughout

---

*This plan will be updated as we progress through development.*
