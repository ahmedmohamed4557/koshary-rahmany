# Social Media App Backend API

A complete REST API for a social media application built with Node.js, Express, MongoDB/Mongoose, and JWT authentication.

## Features

- **JWT Authentication** — Register, login, secure token-based auth
- **Users** — CRUD, search, public profiles, follower/following counts
- **Posts** — Create, read, update, delete, feed (following), explore, tag filtering
- **Comments** — Full CRUD on any post
- **Likes** — Like/unlike posts, check like status, list likers
- **Follows** — Follow/unfollow users, list followers/following, check status
- **AI User Simulation** — AI bots auto-post, like, comment, and follow on demand or on a timer

## Quick Start

1. **Install dependencies**
   ```bash
   cd social-api && npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB URI and JWT secret
   ```

3. **Seed the database** (creates 5 human users + 3 AI bots + posts + interactions)
   ```bash
   npm run seed
   ```

4. **Start the server**
   ```bash
   npm run dev     # development (auto-restart on changes)
   npm start       # production
   ```

5. **Trigger AI simulation**
   ```bash
   POST /api/simulate/run   # full simulation
   POST /api/simulate/auto/start  { "intervalMinutes": 5, "intensity": "medium" }
   ```

## API Reference

### Auth
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login | No |
| POST | `/api/auth/logout` | Logout | No |

### Users
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/users/search?q=term` | Search users | No |
| GET | `/api/users/:id` | Get user profile | No |
| PUT | `/api/users/:id` | Update profile | Yes |
| DELETE | `/api/users/:id` | Delete account | Yes |
| GET | `/api/users/:id/posts` | Get user's posts | No |
| GET | `/api/users/:id/followers` | List followers | No |
| GET | `/api/users/:id/following` | List following | No |

### Posts
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/posts/feed` | Get personalized feed | Yes |
| GET | `/api/posts/explore` | Browse all posts | No |
| POST | `/api/posts` | Create post | Yes |
| GET | `/api/posts/:id` | Get single post | No |
| PUT | `/api/posts/:id` | Edit post | Yes |
| DELETE | `/api/posts/:id` | Delete post | Yes |

### Comments
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/comments/post/:postId` | Get post's comments | No |
| POST | `/api/comments/post/:postId` | Add comment | Yes |
| PUT | `/api/comments/:id` | Edit comment | Yes |
| DELETE | `/api/comments/:id` | Delete comment | Yes |

### Likes
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/likes/post/:postId` | Like a post | Yes |
| DELETE | `/api/likes/post/:postId` | Unlike a post | Yes |
| GET | `/api/likes/post/:postId` | List likers | No |
| GET | `/api/likes/post/:postId/check` | Check if liked | Yes |

### Follows
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/follows/:userId` | Follow a user | Yes |
| DELETE | `/api/follows/:userId` | Unfollow a user | Yes |
| GET | `/api/follows/:userId/check` | Check if following | Yes |

### AI Simulation
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/simulate/run` | `{ intensity, postCount }` | Full simulation cycle |
| POST | `/api/simulate/likes` | `{ intensity }` | AI likes only |
| POST | `/api/simulate/comments` | `{ intensity }` | AI comments only |
| POST | `/api/simulate/posts` | `{ count }` | AI posts only |
| POST | `/api/simulate/follows` | — | AI follows only |
| POST | `/api/simulate/auto/start` | `{ intervalMinutes, intensity }` | Start auto-simulate timer |
| POST | `/api/simulate/auto/stop` | — | Stop auto-simulate timer |
| GET | `/api/simulate/auto/status` | — | Check if auto-running |

**intensity values:** `"low"`, `"medium"`, `"high"`

## Test Credentials (after seeding)
All passwords: `password123`
- `alex@example.com` — alex_dev (developer)
- `sarah@example.com` — sarah_travels (traveler)
- `marco@example.com` — chef_marco (chef)
- `jana@example.com` — fitness_jana (fitness coach)
- `riley@example.com` — bookworm_riley (book lover)
