# ProjectBoard — Collaborative Project Management with Whiteboarding

A full-stack collaborative project management application with integrated TLDraw whiteboarding functionality. Users can create projects, add multiple whiteboard canvases, and share projects with other users — all with persistent state saved to PostgreSQL.

## Live Demo

**Deployment URL:** _[Add your Vercel URL here after deploying]_

---

## Technology Choices

| Layer | Technology | Reason |
|-------|-----------|--------|
| Framework | Next.js 16 (App Router) | Full-stack React framework with API routes, SSR, and file-based routing |
| Language | TypeScript | Type safety, better DX, fewer runtime bugs |
| Styling | Tailwind CSS 4 | Utility-first CSS for rapid, consistent UI development |
| Database | PostgreSQL (Supabase) | Reliable relational DB with JSON support for whiteboard state |
| ORM | Prisma 5 | Type-safe database queries, easy migrations, great DX |
| Auth | iron-session | Lightweight encrypted cookie sessions — no external auth service needed |
| Whiteboarding | TLDraw 4 | Mature, full-featured canvas library with snapshot/restore API |

---

## Features

- **Username-only authentication** — no password required, auto-creates new users
- **Project CRUD** — create, view, update, and delete projects
- **TLDraw whiteboards** — multiple whiteboards per project with full canvas persistence
- **Auto-save** — whiteboard changes auto-save after 5 seconds of inactivity
- **Manual save** — Ctrl+S keyboard shortcut support
- **Project sharing** — share projects with other users by username (with validation)
- **Role-based access** — only owners can delete projects and manage sharing
- **Session persistence** — sessions maintained across page navigation via encrypted cookies
- **Input validation** — both client-side and server-side validation on all inputs
- **Error handling** — user-friendly error messages throughout the application

---

## Database Schema

### ER Diagram

```
┌──────────────┐       ┌──────────────────┐       ┌────────────────┐
│    users      │       │    projects       │       │  whiteboards   │
├──────────────┤       ├──────────────────┤       ├────────────────┤
│ id (PK, UUID)│◄──┐   │ id (PK, UUID)    │◄──┐   │ id (PK, UUID)  │
│ username (UQ)│   │   │ name             │   │   │ name           │
│ created_at   │   └───│ owner_id (FK)    │   └───│ project_id(FK) │
│ updated_at   │       │ description      │       │ state (JSON)   │
└──────┬───────┘       │ created_at       │       │ created_at     │
       │               │ updated_at       │       │ updated_at     │
       │               └────────┬─────────┘       └────────────────┘
       │                        │
       │               ┌────────┴─────────┐
       │               │ project_shares   │
       │               ├──────────────────┤
       └───────────────│ user_id (FK)     │
                       │ project_id (FK)  │
                       │ id (PK, UUID)    │
                       │ created_at       │
                       │ UQ(project_id,   │
                       │    user_id)      │
                       └──────────────────┘
```

### Table Details

#### `users`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | Primary Key, auto-generated |
| username | VARCHAR | Unique, case-insensitive |
| created_at | TIMESTAMP | Default: now() |
| updated_at | TIMESTAMP | Auto-updated |

#### `projects`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | Primary Key, auto-generated |
| name | VARCHAR | Required, max 100 chars |
| description | TEXT | Nullable |
| owner_id | UUID | Foreign Key → users.id (CASCADE) |
| created_at | TIMESTAMP | Default: now() |
| updated_at | TIMESTAMP | Auto-updated |

#### `whiteboards`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | Primary Key, auto-generated |
| name | VARCHAR | Required, max 100 chars |
| project_id | UUID | Foreign Key → projects.id (CASCADE) |
| state | JSON | Stores TLDraw canvas snapshot, default: {} |
| created_at | TIMESTAMP | Default: now() |
| updated_at | TIMESTAMP | Auto-updated |

#### `project_shares`
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | Primary Key, auto-generated |
| project_id | UUID | Foreign Key → projects.id (CASCADE) |
| user_id | UUID | Foreign Key → users.id (CASCADE) |
| created_at | TIMESTAMP | Default: now() |
| — | — | Unique constraint on (project_id, user_id) |

### Key Design Decisions

1. **UUID primary keys** — prevents sequential ID enumeration, safe for public APIs
2. **JSON column for TLDraw state** — stores the complete canvas snapshot flexibly without a rigid schema
3. **Cascade deletes** — deleting a user removes their projects; deleting a project removes its whiteboards and shares
4. **Unique constraint on shares** — prevents duplicate sharing entries
5. **Case-insensitive usernames** — stored lowercase, validated on both client and server

---

## Setup Instructions

### Prerequisites

- **Node.js** 18 or higher
- **npm** (comes with Node.js)
- **PostgreSQL** database — [Supabase](https://supabase.com) free tier recommended

### 1. Clone the repository

```bash
git clone <repository-url>
cd project-manager
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your Supabase credentials:

```env
# Connection pooler URL (for the app — port 6543)
DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct connection URL (for migrations — port 5432)
DIRECT_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# Session secret (any random string, 32+ characters)
SESSION_SECRET="generate-a-random-string-at-least-32-chars"
```

> **Where to get Supabase credentials:**  
> Supabase Dashboard → Settings → Database → Connection string (URI tab)

### 4. Run database migrations

```bash
npx prisma migrate dev --name init
```

This creates all tables (`users`, `projects`, `whiteboards`, `project_shares`) in your database.

### 5. Start the development server

```bash
npm run dev
```

### 6. Open the app

Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

---

## Deployment (Vercel)

### Steps

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) and import the repository
3. Add these environment variables in Vercel project settings:
   - `DATABASE_URL` — Supabase pooler connection string (port 6543)
   - `DIRECT_URL` — Supabase direct connection string (port 5432)
   - `SESSION_SECRET` — random 32+ character string
4. Deploy

Prisma client is auto-generated during build via the `postinstall` script.

### Live URL

_[Add your deployed URL here]_

---

## Testing Guide

### How to Test All Features

#### 1. User Authentication
1. Open the app at the home page
2. Enter any username (e.g., `testuser1`) and click **Continue**
3. You should be redirected to the dashboard
4. Verify the username appears in the top-right header
5. Click **Sign out**, then log in again with the same username — your data should persist
6. Log in with a new username (e.g., `testuser2`) — a new account is auto-created

#### 2. Project Management
1. Click **New Project** on the dashboard
2. Enter a project name and optional description, then click **Create Project**
3. The project should appear on the dashboard with "Owner" badge
4. Click on the project to open it
5. To delete: hover over a project card and click the trash icon (only visible for owned projects)

#### 3. TLDraw Whiteboards
1. Inside a project, click **New Whiteboard**
2. Enter a name and click **Create**
3. Click on the whiteboard to open the TLDraw editor
4. Draw shapes, add text, use any TLDraw tools
5. Click **Save** or press **Ctrl+S** to save manually
6. Changes also auto-save after 5 seconds of inactivity
7. Navigate away and reopen the whiteboard — your drawings should be restored
8. Delete a whiteboard by hovering and clicking the trash icon

#### 4. Project Sharing
1. Log in as `testuser1` and create a project
2. Inside the project, click **Share Project**
3. Enter `testuser2` as the username and click **Share**
4. Verify the shared user appears in the sharing list
5. Log out, log in as `testuser2`
6. The shared project should appear on dashboard with "Shared by testuser1" badge
7. `testuser2` can open the project and edit whiteboards
8. `testuser2` cannot delete the project or manage sharing (owner-only)
9. Log back in as `testuser1` and click **Remove** to revoke access

#### 5. Validation & Error Handling
1. Try logging in with an empty username — should show error
2. Try creating a project with no name — should show error
3. Try sharing with a non-existent username — should show "User not found"
4. Try sharing with yourself — should show error
5. Try sharing the same user twice — should show "already shared"

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts       # POST - login or auto-register
│   │   │   ├── logout/route.ts      # POST - destroy session
│   │   │   └── me/route.ts          # GET  - check session status
│   │   └── projects/
│   │       ├── route.ts             # GET, POST - list/create projects
│   │       └── [id]/
│   │           ├── route.ts         # GET, PATCH, DELETE - single project
│   │           ├── share/route.ts   # POST, DELETE - manage sharing
│   │           └── whiteboards/
│   │               ├── route.ts             # POST - create whiteboard
│   │               └── [whiteboardId]/
│   │                   └── route.ts         # GET, PATCH, DELETE - single whiteboard
│   ├── dashboard/page.tsx           # Projects dashboard
│   ├── projects/[id]/
│   │   ├── page.tsx                 # Project detail + whiteboards + sharing
│   │   └── whiteboards/[whiteboardId]/
│   │       └── page.tsx             # TLDraw editor
│   ├── layout.tsx                   # Root layout
│   ├── page.tsx                     # Login page
│   └── globals.css                  # Global styles + CSS variables
├── lib/
│   ├── prisma.ts                    # Prisma client singleton
│   ├── session.ts                   # iron-session config
│   └── types.ts                     # Shared TypeScript types
└── middleware.ts                     # Route protection
prisma/
├── schema.prisma                    # Database schema
└── migrations/                      # Migration history
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login or create user |
| POST | `/api/auth/logout` | Destroy session |
| GET | `/api/auth/me` | Check current session |
| GET | `/api/projects` | List all accessible projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Get project with whiteboards and shares |
| PATCH | `/api/projects/:id` | Update project (owner only) |
| DELETE | `/api/projects/:id` | Delete project (owner only) |
| POST | `/api/projects/:id/whiteboards` | Create whiteboard |
| GET | `/api/projects/:id/whiteboards/:wbId` | Get whiteboard with state |
| PATCH | `/api/projects/:id/whiteboards/:wbId` | Save whiteboard state |
| DELETE | `/api/projects/:id/whiteboards/:wbId` | Delete whiteboard |
| POST | `/api/projects/:id/share` | Share project with user |
| DELETE | `/api/projects/:id/share?shareId=` | Remove user access |
