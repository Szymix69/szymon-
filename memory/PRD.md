# BioLink Dashboard - PRD

## Original Problem Statement
Build a full clone of frozi.lol bio link management dashboard with:
- All sections (Overview, Analytics, Socials, Customize, Links, Templates, Pages, Inventory, Badges)
- User authentication with login/registration
- Full database with persistent data
- Same dark theme style with neutral logo

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn UI + Phosphor Icons + dnd-kit
- **Backend**: FastAPI + MongoDB + JWT Authentication + Object Storage
- **Database**: MongoDB with collections for users, links, socials, pages, badges, inventory, files, user_sessions

## User Personas
1. **Content Creators** - Need bio link pages to consolidate social presence
2. **Influencers** - Track analytics and engagement
3. **Businesses** - Professional link management with branding

## Core Requirements (Static)
- User registration and login with JWT
- Google OAuth social login
- Dashboard overview with profile stats
- Link management with drag-and-drop reordering
- Social media integration
- Profile customization with avatar upload
- Analytics tracking
- Templates system
- Badges/achievements
- Inventory/decorations

## What's Been Implemented

### Phase 1 (2026-03-29)
- ✅ Complete JWT authentication system
- ✅ Admin seeding on startup
- ✅ Dashboard Layout with sidebar navigation
- ✅ All 10+ dashboard pages (Overview, Analytics, Socials, Customize, Links, Templates, Pages, Inventory, Badges, Gallery, Developer)
- ✅ Dark theme with violet accents

### Phase 2 (2026-03-29)
- ✅ Avatar file upload with object storage integration
- ✅ Drag-and-drop link reordering with dnd-kit
- ✅ Google OAuth social login (Emergent Auth)
- ✅ Gallery image uploads
- ✅ File management system

## API Endpoints

### Auth
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/refresh
- POST /api/auth/google/session (Google OAuth)

### Files
- POST /api/upload/avatar
- POST /api/upload/image
- GET /api/files/{path}
- GET /api/gallery
- DELETE /api/gallery/{file_id}

### Links
- GET /api/links
- POST /api/links
- PUT /api/links/{id}
- DELETE /api/links/{id}
- POST /api/links/reorder

## Test Credentials
- Admin: admin@biolink.io / Admin123!

## Prioritized Backlog

### P0 (Critical) - All Done ✅

### P1 (Important)
- Discord OAuth integration
- Real-time analytics data
- Premium subscription with Stripe
- Public profile pages (/u/username)

### P2 (Nice to have)
- Custom domains
- QR code generation
- Email notifications
- Webhooks for developers

## Next Tasks
1. Discord OAuth integration
2. Stripe integration for premium features
3. Public profile page rendering
4. QR code generation for profiles
