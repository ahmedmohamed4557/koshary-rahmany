# Koshary El Rahmany - Restaurant Management System + Social Media API

## Overview
This Replit contains two projects:
1. **Restaurant App** — Multi-branch management system for "كشري الرحماني" (Koshary El Rahmany). React Native/Expo frontend + Node.js/Express backend connecting to SQL Server.
2. **Social Media API** — Standalone REST API with MongoDB/Mongoose, JWT auth, full CRUD, follow system, likes/comments, and AI user simulation.

---

## Project 1: Restaurant Management System

### Architecture
- **Frontend**: React Native/Expo with file-based routing (expo-router)
- **Backend**: Express.js with TypeScript serving on port 5000
- **Database**: User's external SQL Server (configured via settings screen)
- **Real-time**: Socket.io for live updates across branches
- **Auth**: JWT tokens stored in AsyncStorage, bcryptjs password hashing
- **Language**: Full Arabic (RTL) UI with Cairo font family
- **Theme**: Red/gold color scheme matching koshary restaurant branding

### Project Structure
```
app/
  _layout.tsx          # Root layout (fonts, providers)
  index.tsx            # Entry redirect (db check → login → dashboard)
  login.tsx            # Login screen
  db-settings.tsx      # SQL Server connection config
  (main)/
    _layout.tsx        # Tab navigation with role-based visibility
    dashboard.tsx      # Dashboard with stats & quick actions
    branches.tsx       # Branch CRUD management
    sections.tsx       # Sections & Items hierarchical management
    reports.tsx        # Reports/notifications with status tracking
    workers.tsx        # Workers + attendance + penalties + leaves (4 tabs)
    settings.tsx       # User info, logout, DB settings link

lib/
  auth-context.tsx     # Auth provider (login/logout/token/db status)
  api.ts               # Authenticated fetch wrapper
  socket.ts            # Socket.io client
  query-client.ts      # React Query client + API URL helper

server/
  index.ts             # Express server entry
  routes.ts            # All API routes + Socket.io + report expiration
  db.ts                # SQL Server connection manager (mssql)
  auth.ts              # JWT + bcrypt + role middleware

shared/
  schema.ts            # TypeScript interfaces + role/status constants

constants/
  colors.ts            # Design system colors
```

### Role-Based Access (7 Levels)
1. Admin (مدير النظام) - Full access, DB settings, user management
2. SuperManager (مدير عام) - All branches, sections, reports
3. BranchManager (مدير فرع) - Own branch only
4. SectionManager (مدير قسم) - Own sections only
5. KitchenManager (مدير مطبخ) - Reports status changes
6. KitchenReports (تقارير مطبخ) - View reports only
7. Worker (عامل) - Basic dashboard, attendance

### Database Tables
Branches, Users, Roles, Sections, Items, Reports, Workers, Attendance, Penalties, Leaves, DatabaseSettings

### Key Features
- SQL Server database connection through settings screen
- Real-time sync via Socket.io with branch-specific rooms
- Automatic report expiration checker (every 60 seconds)
- Role-based tab visibility and API route protection
- Arabic RTL interface with Cairo typography

---

## Project 2: Social Media API

### Architecture
- **Runtime**: Node.js (plain JavaScript)
- **Framework**: Express.js v4
- **Database**: MongoDB via Mongoose ODM
- **Auth**: JWT (SOCIAL_JWT_SECRET env var)
- **Port**: 3001
- **Workflow**: "Start Social API"

### Project Structure
```
social-api/
  index.js             # Express entry point, MongoDB connection
  models/
    User.js            # username, email, password, bio, avatar, isAI, counts
    Post.js            # author, content, imageUrl, tags, likesCount, commentsCount
    Comment.js         # post, author, content, isAIGenerated
    Like.js            # post + user (unique index)
    Follow.js          # follower + following (unique index)
  middleware/
    auth.js            # JWT authenticate middleware + generateToken
  routes/
    auth.js            # POST /api/auth/register, login, logout
    users.js           # GET/PUT/DELETE /api/users/:id, search, posts, followers, following
    posts.js           # GET /api/posts/feed, explore; CRUD /api/posts/:id
    comments.js        # CRUD /api/comments/post/:postId and /api/comments/:id
    likes.js           # POST/DELETE /api/likes/post/:postId; list, check
    follows.js         # POST/DELETE /api/follows/:userId; check
    simulate.js        # AI simulation endpoints (run, auto/start, auto/stop)
  ai/
    simulation.js      # AI bot logic: simulateLikes, simulateComments, simulatePosts, simulateFollows
  seed/
    seed.js            # Seeder: 5 human users + 3 AI bots + posts + interactions
  .env.example         # Environment variable template
  README.md            # Full API reference documentation
```

### Required Environment Secrets
- `MONGODB_URI` — MongoDB Atlas connection string (e.g., `mongodb+srv://...`)
- `SOCIAL_JWT_SECRET` — JWT signing secret for social API tokens

### Seed Test Credentials (all passwords: password123)
- alex@example.com (alex_dev)
- sarah@example.com (sarah_travels)
- marco@example.com (chef_marco)
- jana@example.com (fitness_jana)
- riley@example.com (bookworm_riley)

### AI Simulation
- 3 AI bot users seeded in DB (ai_techbot, ai_positivity, ai_curator)
- POST /api/simulate/run — full cycle (posts, likes, comments, follows)
- POST /api/simulate/auto/start — repeating timer (configurable minutes + intensity)
- Intensity levels: low / medium / high
