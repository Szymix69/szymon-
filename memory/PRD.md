# BioLink Dashboard - PRD

## Original Problem Statement
Build a full clone of frozi.lol bio link management dashboard with:
- All sections (Overview, Analytics, Socials, Customize, Links, Templates, Pages, Inventory, Badges)
- User authentication with login/registration
- Full database with persistent data
- Same dark theme style with neutral logo

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn UI + Phosphor Icons
- **Backend**: FastAPI + MongoDB + JWT Authentication
- **Database**: MongoDB with collections for users, links, socials, pages, badges, inventory

## User Personas
1. **Content Creators** - Need bio link pages to consolidate social presence
2. **Influencers** - Track analytics and engagement
3. **Businesses** - Professional link management with branding

## Core Requirements (Static)
- User registration and login with JWT
- Dashboard overview with profile stats
- Link management (CRUD)
- Social media integration
- Profile customization
- Analytics tracking
- Templates system
- Badges/achievements
- Inventory/decorations

## What's Been Implemented (2026-03-29)
- ✅ Complete authentication system (register, login, logout, JWT with httpOnly cookies)
- ✅ Admin seeding on startup
- ✅ Dashboard Layout with sidebar navigation
- ✅ Overview page with stats cards and profile completion
- ✅ Analytics page with charts (views, clicks, countries, referrers)
- ✅ Socials management page
- ✅ Profile customization page
- ✅ Links management with CRUD
- ✅ Templates gallery
- ✅ Pages management
- ✅ Inventory system
- ✅ Badges collection
- ✅ Gallery (lurk.pics equivalent)
- ✅ Developer portal with API key
- ✅ Dark theme with violet accents

## Test Credentials
- Admin: admin@biolink.io / Admin123!

## Prioritized Backlog
### P0 (Critical)
- All implemented ✅

### P1 (Important)
- File upload for avatars/images (object storage)
- Real-time analytics data
- Drag-and-drop link reordering

### P2 (Nice to have)
- Discord OAuth integration
- Premium subscription with Stripe
- Custom domains
- QR code generation
- Email notifications

## Next Tasks
1. Add file upload functionality for avatars
2. Implement drag-and-drop for links reordering
3. Add premium features and Stripe integration
4. Discord OAuth for social login
