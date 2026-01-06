# TRADEPOST - COMPLETE PRICING & TIER STRUCTURE

## 📊 **USER TIERS**

### **Tier 0 — Guest (Free)**
- Can create a profile
- **2 free listings per month**
- Can buy top-ups
- **Cannot buy boosts**
- **1 image per listing**
- Normal visibility (visibility linked to boosts, not tier)

---

### **Tier 1 — Starter (R100/month)**
- Monthly subscription (auto-renew)
- **10 active listings** (R10 per listing)
- **2 free boosts per month**
- Normal visibility
- **5 images per listing**
- Can buy top-ups
- Can buy boosts

---

### **Tier 2 — Standard (R250/month)**
- Monthly subscription (auto-renew)
- **30 active listings** (R8.33 per listing)
- **5 free boosts per month**
- Normal visibility
- **5 images per listing**
- Can buy top-ups
- Can buy boosts

---

### **Tier 3 — Enterprise (R2000/month)**
- Monthly subscription (auto-renew)
- **400 active listings** (R5 per listing)
- **NO free boosts** (but pay R5 per listing vs R10 for other tiers)
- **5 images per listing**
- Can buy top-ups at **R5 per listing** (half price vs other tiers)
- Soft cap: **1000 listing credits in bank at any time**
- Admin can raise cap for trusted sellers

---

## 💰 **TOP-UPS** (One-time purchases, credits never expire)

### Regular Tiers (Guest, Starter, Standard):
- **Small Top-up:** 10 listings = **R100**
- **Medium Top-up:** 30 listings = **R270**
- **Large Top-up:** 100 listings = **R800**

### Enterprise Tier:
- **Enterprise Top-up:** R5 per listing (half price)
- Example: 100 listings = **R500**

### Top-up Rules:
- Credits **never expire**
- Used **LAST** (tier monthly allowance used first)
- Soft cap to prevent hoarding (protect against future price increases)

---

## ⭐ **LISTING BOOSTS** (Promote individual items)

### Boost Types (7 days duration each):
- **Highlight Boost:** Visual highlight = **R5**
- **Top Boost:** Increased ranking (24 hours) = **R10**
- **Featured Boost:** Listing enters Featured section = **R15**

### Boost Bundles (x20):
- **20 Highlight Boosts** = **R100** (R5 each, saves transaction fees)
- **20 Top Boosts** = **R200** (R10 each)
- **20 Featured Boosts** = **R300** (R15 each)

### Boost Rules:
- **Stacking allowed** (can use multiple boosts on same listing)
- Credits **never expire**
- Can only activate when slots available
- User can schedule boost activation
- Soft cap on boost bank (prevent hoarding)

---

## 🏢 **BUSINESS/PROFILE BOOSTS** (Weekly packages)

Promotes entire business profile/all listings via banner ads

### Weekly Plans:
- **Standard Boost:** 7 days = **R50/week** (limited ad impressions)
- **Premium Boost:** 7 days = **R100/week** (more impressions)
- **Enterprise Boost:** 7 days = **R200/week** (maximum visibility)

### Business Boost Bundles (x20):
- **20 Standard Weeks** = **R1000** (R50 each)
- **20 Premium Weeks** = **R2000** (R100 each)
- **20 Enterprise Weeks** = **R4000** (R200 each)

### Business Boost Rules:
- Can purchase in bulk and leave in "bank"
- Activate when needed and when slots available
- Soft cap on bank to prevent hoarding
- Credits never expire

---

## 💳 **PAYMENT PROVIDERS**

### Priority Order:
1. **PayFast** (Primary) - For SA customers
   - Merchant ID: 32367509
   - Account: admin@cosmoshift.app
   - Webhook URL: TBD
   - Notify URL: TBD

2. **PayStack** (Secondary) - For African expansion
   - Account details: TBD

3. **PayPal** (Future) - When FNB account sorted

---

## 🔄 **SUBSCRIPTION BEHAVIOR**

### Auto-Renewal:
- All paid tiers = **auto-renew** by default
- User receives email **3 days before** debit
- **Grace period: 7 days** if payment fails
- During grace: all features remain active
- After grace: downgrade to Free tier

### Payment Failure Handling:
- Email sent 3 days before debit
- Single automatic retry on billing date
- No multiple bank hammering (avoid bank charges)
- Manual payment option available during grace
- After 7 days grace: downgrade, excess listings hidden

### Cancellation:
- User can cancel anytime
- Remains active until end of paid period
- Then downgrades to Free tier

---

## 📧 **EMAIL ALIASES**

Confirmed email addresses:
- `admin@cosmoshift.app` - Admin/PayFast
- `noreply@cosmoshift.app` - System notifications
- `moderation@cosmoshift.app` - Content moderation
- `privacy@cosmoshift.app` - Privacy inquiries
- Additional aliases: TBD

---

## 🌐 **DOMAIN STRUCTURE**

- Main domain: **cosmoshift.app** (at Namecheap)
- App subdomain: **tradepost.cosmoshift.app**
- Landing page: TBD (possibly on main domain)

---

## 🎨 **BRANDING**

- **Company:** Cosmoshift
- **App Name:** Tradepost
- **Colors:** Aurora theme (purple/rainbow moving colors)
- **Logo:** TBD (cosmos flower + universe concept)

---

## 📝 **IMPORTANT NOTES**

1. **VAT Compliance:** All prices include 15% VAT for SA
2. **Visibility Model:** Tied to boosts, NOT tier level
3. **Credits Usage Priority:** 
   - Use tier monthly allowance first (expires in 3 months)
   - Use top-ups last (never expire)
4. **Enterprise Special Rules:**
   - Pay R5 per listing (vs R10 for other tiers)
   - Soft cap: 1000 credits in bank
   - Can be raised by admin for trusted sellers
5. **Anti-Hoarding Protection:**
   - Soft caps on credit banks
   - Prevents abuse of future price increases
6. **Boost Slot Management:**
   - Only run when system capacity exists
   - User scheduling allowed
   - Prevents over-booking

---

## 🔐 **PAYMENT SECURITY**

- All webhooks use signature verification
- Idempotency checks prevent double-crediting
- Fraud detection for unusual patterns
- Refunds only for non-delivery or double charges
- No partial refunds for used credits

---

*This document is based on ChatGPT conversation history and will be used as the foundation for Tradepost development.*
