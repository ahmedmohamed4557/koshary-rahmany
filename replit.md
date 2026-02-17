# Koshary El Rahmany - Restaurant Management System

## Overview
Multi-branch restaurant management system for "كشري الرحماني" (Koshary El Rahmany). Built with React Native/Expo frontend and Node.js/Express backend connecting to user's SQL Server database.

## Architecture
- **Frontend**: React Native/Expo with file-based routing (expo-router)
- **Backend**: Express.js with TypeScript serving on port 5000
- **Database**: User's external SQL Server (configured via settings screen)
- **Real-time**: Socket.io for live updates across branches
- **Auth**: JWT tokens stored in AsyncStorage, bcryptjs password hashing
- **Language**: Full Arabic (RTL) UI with Cairo font family
- **Theme**: Red/gold color scheme matching koshary restaurant branding

## Project Structure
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

## Role-Based Access (7 Levels)
1. Admin (مدير النظام) - Full access, DB settings, user management
2. SuperManager (مدير عام) - All branches, sections, reports
3. BranchManager (مدير فرع) - Own branch only
4. SectionManager (مدير قسم) - Own sections only
5. KitchenManager (مدير مطبخ) - Reports status changes
6. KitchenReports (تقارير مطبخ) - View reports only
7. Worker (عامل) - Basic dashboard, attendance

## Database Tables
Branches, Users, Roles, Sections, Items, Reports, Workers, Attendance, Penalties, Leaves, DatabaseSettings

## Key Features
- SQL Server database connection through settings screen
- Real-time sync via Socket.io with branch-specific rooms
- Automatic report expiration checker (every 60 seconds)
- Role-based tab visibility and API route protection
- Arabic RTL interface with Cairo typography
