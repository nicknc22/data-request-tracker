# Data Request Tracker

A simple web app for managing data requests across multiple sourcing projects. Built with React, Node/Express, and SQLite.

## Features

- Track data requests across 20-50 concurrent sourcing projects
- Auto-populate data request items from category templates (IT, Telecom, PBM, Other)
- Manage contacts per project
- Track status: Not Requested → Requested → Partial → Received → N/A
- Activity logs for each data request item
- Export client checklists as printable PDFs
- Dashboard with progress tracking and overdue alerts

## Tech Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Node.js + Express
- **Database**: SQLite (via better-sqlite3)
- **No authentication** (single user)

## Quick Start

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd data-request-tracker

# Install all dependencies
npm run install:all
```

### Development

```bash
# Start both frontend and backend in development mode
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3001

### Production Build

```bash
# Build the frontend
npm run build

# Start the production server
npm start
```

The production server serves the React build from Express on port 3001.

## Project Structure

```
data-request-tracker/
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── api/           # API client
│   │   ├── components/    # UI components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── pages/         # Page components
│   │   └── utils/         # Utility functions
│   └── ...
├── server/                 # Express backend
│   ├── src/
│   │   ├── db/            # Database setup & schema
│   │   ├── routes/        # API routes
│   │   ├── templates/     # Category templates
│   │   └── index.js       # Server entry point
│   └── data/              # SQLite database location
└── ...
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | List all projects with stats |
| GET | `/api/projects/:id` | Get project with contacts and items |
| POST | `/api/projects` | Create new project |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| GET | `/api/projects/:id/export` | Get export data |
| POST | `/api/projects/:id/contacts` | Add contact |
| PUT | `/api/contacts/:id` | Update contact |
| DELETE | `/api/contacts/:id` | Delete contact |
| POST | `/api/projects/:id/data-requests` | Add data request item |
| PUT | `/api/data-requests/:id` | Update data request item |
| PATCH | `/api/data-requests/:id/status` | Quick status update |
| DELETE | `/api/data-requests/:id` | Delete data request item |
| POST | `/api/data-requests/:id/activity-logs` | Add activity log |

## Deployment

### Railway

1. Connect your repository to Railway
2. Railway will automatically detect the Node.js project
3. The `railway.json` config handles the build and start commands

### Environment Variables

See `.env.example` for available configuration:

- `PORT` - Server port (default: 3001)
- `DATABASE_PATH` - SQLite database location
- `NODE_ENV` - Environment (development/production)

## License

MIT
