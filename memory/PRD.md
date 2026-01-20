# Tradepost - Product Requirements Document

## Original Problem Statement
Build a feature-rich, geolocation-based marketplace app called "Tradepost" - a trusted South African classifieds platform where users connect and handle transactions privately (like Gumtree but with verified users and AI-powered moderation).

## Platform
- Progressive Web App (PWA) - responsive on all devices
- Tech Stack: FastAPI (Python) + React + MongoDB

## User Personas
1. **Individual Sellers** - People selling personal items
2. **Business Sellers** - SMEs and agencies needing bulk listings
3. **Moderators** - Platform staff reviewing content
4. **Buyers/Browsers** - Users searching for items

## Core Requirements

### User Authentication
- [x] Email/password registration and login
- [x] JWT-based authentication with refresh tokens
- [x] User profile management
- [ ] Forgot password flow
- [ ] Email verification

### User Tiers (Freemium Model)
- **Free**: 2 listings, 1 image per listing
- **Starter**: 10 listings, 5 images, boosted visibility
- **Standard**: 30 listings, branding options
- **Enterprise**: 400+ listings, custom features

### Listing Management
- [x] Create listing with title, description, category, price, location
- [x] New listings go to `PENDING_REVIEW` status
- [x] Edit listing (triggers re-review if content changed)
- [x] Delete listing
- [x] View my listings with status badges
- [x] Public browse page (only shows `ACTIVE` listings)
- [x] Single listing detail page
- [ ] Image upload for listings
- [ ] Boost/promote listings

### Moderation System
- [x] Moderator dashboard at `/moderation`
- [x] View pending listings queue
- [x] Approve listing (sets status to `active`)
- [x] Reject listing with reason
- [ ] User profile moderation
- [ ] Content moderation for messages

### Safety Alerts (Neighborhood Watch)
- [x] Post location-based safety alerts
- [x] Filter by alert type (fire, break-in, accident, road closure)
- [x] Filter by distance radius
- [x] View alert details

### Verification System
- [x] Individual ID verification (SA 13-digit ID)
- [x] Business CIPC document verification
- [x] Age verification extracted from ID
- **Note**: AI verification is currently MOCKED with rule-based logic

### Payment Integration
- **Status**: NOT YET IMPLEMENTED
- Credentials stored in `/app/backend/.env.payment`
- PayFast (South African payments)
- PayStack (Pan-African payments)
- PayPal (International - future)

## What's Been Implemented (January 2026)

### Backend (FastAPI)
- User registration/login with JWT
- Full listing CRUD with status workflow
- Moderation queue and approve/reject endpoints
- Safety alerts CRUD
- ID and business verification endpoints
- Categories endpoint
- Profile update endpoint

### Frontend (React)
- Landing page with pricing tiers
- Login/Registration pages
- Dashboard with listing management
- Edit/Delete listing modals
- Browse listings (public)
- Listing detail page
- Moderation dashboard
- Safety alerts page with filters
- Verification page (ID + Business)
- Profile page with credits display

### Database (MongoDB)
- users collection
- listings collection
- safety_alerts collection
- verification_documents collection

## Known MOCKED Services
1. `verify_id_document_ai` - Rule-based ID verification
2. `verify_business_document_ai` - Rule-based CIPC verification
3. `moderate_message_content_ai` - Rule-based content moderation
4. `moderate_listing_content_ai` - Rule-based listing moderation

## Test Credentials
- **Test User**: testuser@tradepost.com / TestPass123
- **Moderator**: moderator@test.com / Password

## Prioritized Backlog

### P0 (Critical - Next Sprint)
- [ ] Payment integration (PayFast & PayStack)
- [ ] Image upload for listings
- [ ] Email verification flow

### P1 (High Priority)
- [ ] Kids Games Section ("CosmoClown" and games)
- [ ] AI Assistant integration (chat)
- [ ] Forgot password flow
- [ ] Real AI verification (replace mocks)

### P2 (Medium Priority)
- [ ] Full admin dashboard (analytics, user management)
- [ ] Business boost/ad impression limits
- [ ] Messaging between users
- [ ] Favorites/saved listings

### P3 (Low Priority)
- [ ] Voice interaction capabilities
- [ ] PWA optimization (install to homescreen)
- [ ] Google Maps integration
- [ ] International expansion (PayPal)

## API Endpoints Reference

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Listings
- `GET /api/listings` - Browse public listings
- `GET /api/listings/{id}` - Get single listing
- `POST /api/listings` - Create listing
- `PUT /api/listings/{id}` - Update listing
- `DELETE /api/listings/{id}` - Delete listing
- `GET /api/listings/my/all` - Get my listings

### Moderation
- `GET /api/moderation/queue` - Get pending items
- `POST /api/moderation/approve-listing/{id}` - Approve listing
- `POST /api/moderation/reject-listing/{id}` - Reject listing

### Safety Alerts
- `GET /api/safety-alerts` - Get alerts (with filters)
- `POST /api/safety-alerts` - Create alert

### Verification
- `POST /api/verification/id-document` - Submit ID verification
- `POST /api/verification/business-document` - Submit business verification

### Other
- `GET /api/categories` - Get listing categories
- `GET /api/health` - Health check
