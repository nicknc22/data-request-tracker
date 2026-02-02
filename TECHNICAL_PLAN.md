# Data Request Tracker — Technical Plan

## Table of Contents
1. [Project Structure](#1-project-structure)
2. [Database Schema](#2-database-schema)
3. [API Design](#3-api-design)
4. [Frontend Architecture](#4-frontend-architecture)
5. [Component Breakdown](#5-component-breakdown)
6. [State Management](#6-state-management)
7. [Category Templates Implementation](#7-category-templates-implementation)
8. [Implementation Phases](#8-implementation-phases)
9. [Technical Decisions & Rationale](#9-technical-decisions--rationale)
10. [Deployment Configuration](#10-deployment-configuration)

---

## 1. Project Structure

```
data-request-tracker/
├── client/                     # React frontend (Vite)
│   ├── public/
│   │   └── favicon.ico
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   │   ├── ui/             # Base UI primitives
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Badge.jsx
│   │   │   │   ├── Input.jsx
│   │   │   │   ├── Select.jsx
│   │   │   │   ├── Table.jsx
│   │   │   │   ├── Modal.jsx
│   │   │   │   └── Card.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   ├── ContactList.jsx
│   │   │   ├── DataRequestTable.jsx
│   │   │   ├── ActivityLog.jsx
│   │   │   └── ProjectCard.jsx
│   │   ├── pages/              # Page-level components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── ProjectDetail.jsx
│   │   │   ├── NewProject.jsx
│   │   │   └── ClientExport.jsx
│   │   ├── hooks/              # Custom React hooks
│   │   │   ├── useProjects.js
│   │   │   ├── useProject.js
│   │   │   ├── useDataRequests.js
│   │   │   └── useContacts.js
│   │   ├── api/                # API client functions
│   │   │   └── index.js
│   │   ├── utils/              # Utility functions
│   │   │   ├── dates.js
│   │   │   └── calculations.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── server/                     # Express backend
│   ├── src/
│   │   ├── db/
│   │   │   ├── index.js        # Database connection & setup
│   │   │   ├── schema.sql      # SQL schema definition
│   │   │   └── migrations/     # Future migrations if needed
│   │   ├── routes/
│   │   │   ├── projects.js
│   │   │   ├── contacts.js
│   │   │   ├── dataRequests.js
│   │   │   └── activityLogs.js
│   │   ├── templates/          # Category templates data
│   │   │   └── index.js
│   │   ├── middleware/
│   │   │   └── errorHandler.js
│   │   └── index.js            # Express app entry point
│   ├── data/                   # SQLite database file location
│   │   └── .gitkeep
│   └── package.json
│
├── package.json                # Root package.json for scripts
├── README.md
├── TECHNICAL_PLAN.md
└── .gitignore
```

---

## 2. Database Schema

### SQL Schema Definition

```sql
-- server/src/db/schema.sql

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    client TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('IT', 'Telecom', 'PBM', 'Other')),
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Complete')),
    created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_date DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Contacts table
CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    role_title TEXT,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Data Request Items table
CREATE TABLE IF NOT EXISTS data_request_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    assigned_contact_id INTEGER,
    description TEXT NOT NULL,
    wave INTEGER NOT NULL CHECK (wave IN (1, 2, 3, 4)),
    status TEXT NOT NULL DEFAULT 'Not Requested'
        CHECK (status IN ('Not Requested', 'Requested', 'Partial', 'Received', 'N/A')),
    requested_date DATE,
    due_date DATE,
    received_date DATE,
    notes TEXT,
    created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_contact_id) REFERENCES contacts(id) ON DELETE SET NULL
);

-- Activity Logs table
CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    data_request_item_id INTEGER NOT NULL,
    entry TEXT NOT NULL,
    created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (data_request_item_id) REFERENCES data_request_items(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_contacts_project ON contacts(project_id);
CREATE INDEX IF NOT EXISTS idx_data_requests_project ON data_request_items(project_id);
CREATE INDEX IF NOT EXISTS idx_data_requests_contact ON data_request_items(assigned_contact_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_item ON activity_logs(data_request_item_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);

-- Trigger to update updated_date on projects
CREATE TRIGGER IF NOT EXISTS update_project_timestamp
    AFTER UPDATE ON projects
    FOR EACH ROW
BEGIN
    UPDATE projects SET updated_date = CURRENT_TIMESTAMP WHERE id = OLD.id;
END;

-- Trigger to update updated_date on data_request_items
CREATE TRIGGER IF NOT EXISTS update_data_request_timestamp
    AFTER UPDATE ON data_request_items
    FOR EACH ROW
BEGIN
    UPDATE data_request_items SET updated_date = CURRENT_TIMESTAMP WHERE id = OLD.id;
END;
```

### Entity Relationship Diagram

```
┌─────────────┐       ┌─────────────┐       ┌───────────────────┐       ┌───────────────┐
│  projects   │       │  contacts   │       │ data_request_items│       │ activity_logs │
├─────────────┤       ├─────────────┤       ├───────────────────┤       ├───────────────┤
│ id (PK)     │──┐    │ id (PK)     │──┐    │ id (PK)           │──┐    │ id (PK)       │
│ name        │  │    │ project_id  │──┘    │ project_id (FK)   │  │    │ data_request_ │
│ client      │  │    │ name        │       │ assigned_contact_ │  │    │   item_id(FK) │
│ category    │  │    │ email       │       │   id (FK)         │  └────│ entry         │
│ status      │  │    │ role_title  │       │ description       │       │ created_date  │
│ created_date│  │    └─────────────┘       │ wave              │       └───────────────┘
│ updated_date│  │                          │ status            │
└─────────────┘  │                          │ requested_date    │
                 │                          │ due_date          │
                 │                          │ received_date     │
                 └──────────────────────────│ notes             │
                                            │ created_date      │
                                            │ updated_date      │
                                            └───────────────────┘
```

---

## 3. API Design

### Base URL
- Development: `http://localhost:3001/api`
- Production: `/api` (served by same origin)

### Endpoints

#### Projects

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/projects` | List all projects (with computed stats) |
| GET | `/projects/:id` | Get single project with contacts and data requests |
| POST | `/projects` | Create new project (triggers template population) |
| PUT | `/projects/:id` | Update project details |
| DELETE | `/projects/:id` | Delete project and all related data |

**GET /projects Response:**
```json
{
  "projects": [
    {
      "id": 1,
      "name": "IT Infrastructure Review",
      "client": "Acme Corp",
      "category": "IT",
      "status": "Active",
      "created_date": "2024-01-15T10:30:00Z",
      "updated_date": "2024-01-20T14:22:00Z",
      "stats": {
        "total_items": 15,
        "received_count": 8,
        "na_count": 2,
        "percent_complete": 61.5,
        "overdue_count": 3,
        "oldest_outstanding_date": "2024-01-18"
      }
    }
  ]
}
```

**GET /projects/:id Response:**
```json
{
  "project": {
    "id": 1,
    "name": "IT Infrastructure Review",
    "client": "Acme Corp",
    "category": "IT",
    "status": "Active",
    "created_date": "2024-01-15T10:30:00Z",
    "updated_date": "2024-01-20T14:22:00Z"
  },
  "contacts": [
    {
      "id": 1,
      "name": "John Smith",
      "email": "john@acme.com",
      "role_title": "IT Director"
    }
  ],
  "dataRequestItems": [
    {
      "id": 1,
      "description": "Current contract(s)",
      "wave": 1,
      "status": "Received",
      "assigned_contact_id": 1,
      "assigned_contact_name": "John Smith",
      "requested_date": "2024-01-16",
      "due_date": "2024-01-23",
      "received_date": "2024-01-19",
      "notes": null,
      "activity_logs": [
        {
          "id": 1,
          "entry": "Requested via email",
          "created_date": "2024-01-16T09:00:00Z"
        }
      ]
    }
  ]
}
```

**POST /projects Request:**
```json
{
  "name": "Telecom Audit",
  "client": "BigCo Inc",
  "category": "Telecom"
}
```

#### Contacts

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/projects/:projectId/contacts` | Add contact to project |
| PUT | `/contacts/:id` | Update contact |
| DELETE | `/contacts/:id` | Delete contact |

**POST /projects/:projectId/contacts Request:**
```json
{
  "name": "Jane Doe",
  "email": "jane@bigco.com",
  "role_title": "Procurement Manager"
}
```

#### Data Request Items

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/projects/:projectId/data-requests` | Add custom data request item |
| PUT | `/data-requests/:id` | Update data request item |
| PATCH | `/data-requests/:id/status` | Quick status update (handles date auto-fill) |
| DELETE | `/data-requests/:id` | Delete data request item |

**PATCH /data-requests/:id/status Request:**
```json
{
  "status": "Received"
}
```

**PATCH /data-requests/:id/status Response:**
```json
{
  "id": 5,
  "status": "Received",
  "received_date": "2024-01-22",
  "updated_date": "2024-01-22T16:45:00Z"
}
```

#### Activity Logs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/data-requests/:itemId/activity-logs` | Add activity log entry |

**POST /data-requests/:itemId/activity-logs Request:**
```json
{
  "entry": "Follow-up email sent to John"
}
```

#### Export

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/projects/:id/export` | Get export-ready data for client checklist |

**GET /projects/:id/export Response:**
```json
{
  "project": {
    "name": "IT Infrastructure Review",
    "client": "Acme Corp"
  },
  "waves": {
    "1": [
      {
        "description": "Current contract(s)",
        "assigned_contact_name": "John Smith",
        "due_date": "2024-01-23",
        "status": "Requested"
      }
    ],
    "2": [...]
  }
}
```

### Error Response Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Project name is required",
    "field": "name"
  }
}
```

---

## 4. Frontend Architecture

### Routing Structure

Using React Router v6:

```jsx
// App.jsx routes
<Routes>
  <Route path="/" element={<Dashboard />} />
  <Route path="/projects/new" element={<NewProject />} />
  <Route path="/projects/:id" element={<ProjectDetail />} />
  <Route path="/projects/:id/export" element={<ClientExport />} />
</Routes>
```

### Data Fetching Strategy

Use a simple custom hooks approach with fetch:

```javascript
// hooks/useProjects.js
export function useProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.getProjects();
      setProjects(response.projects);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return { projects, loading, error, refetch: fetchProjects };
}
```

### API Client

```javascript
// api/index.js
const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Request failed');
  }

  return response.json();
}

export const api = {
  // Projects
  getProjects: () => request('/projects'),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (data) => request('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  // Contacts
  createContact: (projectId, data) => request(`/projects/${projectId}/contacts`, { method: 'POST', body: JSON.stringify(data) }),
  updateContact: (id, data) => request(`/contacts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteContact: (id) => request(`/contacts/${id}`, { method: 'DELETE' }),

  // Data Requests
  createDataRequest: (projectId, data) => request(`/projects/${projectId}/data-requests`, { method: 'POST', body: JSON.stringify(data) }),
  updateDataRequest: (id, data) => request(`/data-requests/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateDataRequestStatus: (id, status) => request(`/data-requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteDataRequest: (id) => request(`/data-requests/${id}`, { method: 'DELETE' }),

  // Activity Logs
  createActivityLog: (itemId, entry) => request(`/data-requests/${itemId}/activity-logs`, { method: 'POST', body: JSON.stringify({ entry }) }),

  // Export
  getExportData: (projectId) => request(`/projects/${projectId}/export`),
};
```

---

## 5. Component Breakdown

### Page Components

#### Dashboard.jsx
**Purpose:** Display overview of all active projects with key metrics

**State:**
- `projects` - Array of projects with computed stats
- `filters` - { category: string | null, status: string | null }
- `sortConfig` - { key: string, direction: 'asc' | 'desc' }

**Child Components:**
- `ProjectsTable` - Sortable, filterable table of projects
- Filter dropdowns for category and status
- Link to create new project

**Key Features:**
- Computed columns: % complete, overdue count, next follow-up
- Click row to navigate to project detail
- Sort by any column

---

#### ProjectDetail.jsx
**Purpose:** Full view and management of a single project

**State:**
- `project` - Project details
- `contacts` - Array of contacts
- `dataRequestItems` - Array of items with activity logs
- `expandedItems` - Set of item IDs with expanded activity logs
- `editingNotes` - Item ID currently being edited for notes

**Child Components:**
- `ProjectHeader` - Name, client, category, status toggle
- `ContactList` - Editable list of contacts
- `DataRequestTable` - Grouped by wave, inline editing
- `AddItemModal` - Form for adding custom data request
- `AddContactModal` - Form for adding new contact
- `ActivityLogPanel` - Expandable activity log per item

**Key Features:**
- Inline status dropdown changes
- Inline notes editing
- Expandable activity logs
- Add activity log entry
- Export button linking to ClientExport

---

#### NewProject.jsx
**Purpose:** Form to create a new project

**State:**
- `formData` - { name, client, category }
- `submitting` - Boolean loading state
- `error` - Error message if submission fails

**Behavior:**
- On submit: POST to /projects, redirect to /projects/:id
- Category selection shows preview of items that will be created

---

#### ClientExport.jsx
**Purpose:** Printable checklist for sending to clients

**State:**
- `exportData` - Formatted data from API
- `loading` - Boolean

**Features:**
- Clean, professional layout
- Grouped by wave
- Only shows outstanding items (Not Requested, Requested, Partial)
- Print-friendly CSS (hide navigation, full width)
- Optional: Download as PDF button

---

### Reusable Components

#### StatusBadge.jsx
```jsx
const STATUS_STYLES = {
  'Not Requested': 'bg-gray-100 text-gray-700',
  'Requested': 'bg-blue-100 text-blue-700',
  'Partial': 'bg-amber-100 text-amber-700',
  'Received': 'bg-green-100 text-green-700',
  'N/A': 'bg-gray-50 text-gray-400',
};

function StatusBadge({ status }) {
  return (
    <span className={`px-2 py-1 rounded text-sm font-medium ${STATUS_STYLES[status]}`}>
      {status}
    </span>
  );
}
```

#### DataRequestTable.jsx
**Props:**
- `items` - Array of data request items
- `contacts` - Array of contacts for assignment dropdown
- `onStatusChange` - (itemId, newStatus) => void
- `onNotesChange` - (itemId, newNotes) => void
- `onAssignContact` - (itemId, contactId) => void
- `onAddActivityLog` - (itemId, entry) => void
- `expandedItems` - Set of expanded item IDs
- `onToggleExpand` - (itemId) => void

**Renders:**
- Items grouped by wave (1, 2, 3, 4)
- Each wave as a collapsible section
- Table columns: Description, Contact, Status, Requested, Due, Received, Notes, Actions

#### ContactList.jsx
**Props:**
- `contacts` - Array of contacts
- `onAdd` - () => void (opens add modal)
- `onEdit` - (contact) => void
- `onDelete` - (contactId) => void

#### ActivityLog.jsx
**Props:**
- `logs` - Array of activity log entries
- `onAddEntry` - (entry: string) => void
- `expanded` - Boolean

---

## 6. State Management

### Approach: Local State with Custom Hooks

Given the single-user, relatively simple nature of the app, use local React state with custom hooks rather than a global state library.

**Pattern:**
```javascript
// In ProjectDetail.jsx
const { project, contacts, dataRequestItems, loading, error, refetch } = useProject(projectId);

// Optimistic updates for status changes
const handleStatusChange = async (itemId, newStatus) => {
  // Optimistically update local state
  setDataRequestItems(prev =>
    prev.map(item =>
      item.id === itemId
        ? { ...item, status: newStatus, received_date: newStatus === 'Received' ? new Date().toISOString().split('T')[0] : item.received_date }
        : item
    )
  );

  try {
    await api.updateDataRequestStatus(itemId, newStatus);
  } catch (err) {
    // Revert on error
    refetch();
    showError('Failed to update status');
  }
};
```

### Why Not Redux/Zustand?

- Single user means no complex synchronization needs
- Data naturally scoped to pages (dashboard = projects list, detail = single project)
- Custom hooks provide clean abstraction
- Simpler mental model, less boilerplate

---

## 7. Category Templates Implementation

### Template Data Structure

```javascript
// server/src/templates/index.js

const BASELINE_ITEMS = [
  // Wave 1
  { description: 'Current contract(s)', wave: 1 },
  { description: 'Current pricing schedule', wave: 1 },
  { description: 'Annual spend summary (last 12 months)', wave: 1 },
  { description: 'Vendor contact information', wave: 1 },
  // Wave 2
  { description: 'Last 12 months of invoices', wave: 2 },
  { description: 'Usage/volume data (last 12 months)', wave: 2 },
  { description: 'Service inventory / asset list', wave: 2 },
];

const IT_ADDONS = [
  // Wave 1
  { description: 'Software license counts and types', wave: 1 },
  { description: 'License renewal dates', wave: 1 },
  { description: 'Infrastructure specifications', wave: 1 },
  // Wave 2
  { description: 'Support ticket volume / SLA performance data', wave: 2 },
  { description: 'User count by location', wave: 2 },
];

const TELECOM_ADDONS = [
  // Wave 1
  { description: 'Circuit/line inventory', wave: 1 },
  { description: 'Current carrier contracts by location', wave: 1 },
  // Wave 2
  { description: 'Call volume data (last 12 months)', wave: 2 },
  { description: 'Mobile device inventory', wave: 2 },
  { description: 'International usage data', wave: 2 },
];

const PBM_ADDONS = [
  // Wave 1
  { description: 'Pharmacy claims data (last 12 months)', wave: 1 },
  { description: 'Current formulary', wave: 1 },
  { description: 'Employee census file', wave: 1 },
  { description: 'Plan design documents', wave: 1 },
  // Wave 2
  { description: 'Rebate schedule / rebate reconciliation reports', wave: 2 },
  { description: 'Specialty pharmacy carve-out details', wave: 2 },
  { description: 'Mail order utilization data', wave: 2 },
  { description: 'Clinical program descriptions', wave: 2 },
];

export function getTemplateItems(category) {
  const items = [...BASELINE_ITEMS];

  switch (category) {
    case 'IT':
      items.push(...IT_ADDONS);
      break;
    case 'Telecom':
      items.push(...TELECOM_ADDONS);
      break;
    case 'PBM':
      items.push(...PBM_ADDONS);
      break;
    case 'Other':
      // Only baseline items
      break;
  }

  return items;
}
```

### Template Application on Project Creation

```javascript
// In projects route handler
router.post('/', async (req, res) => {
  const { name, client, category } = req.body;

  // Validate
  if (!name || !client || !category) {
    return res.status(400).json({ error: { message: 'Missing required fields' } });
  }

  const db = getDb();

  try {
    // Create project
    const projectResult = db.prepare(
      'INSERT INTO projects (name, client, category) VALUES (?, ?, ?)'
    ).run(name, client, category);

    const projectId = projectResult.lastInsertRowid;

    // Get template items and insert them
    const templateItems = getTemplateItems(category);
    const insertItem = db.prepare(
      'INSERT INTO data_request_items (project_id, description, wave) VALUES (?, ?, ?)'
    );

    for (const item of templateItems) {
      insertItem.run(projectId, item.description, item.wave);
    }

    res.status(201).json({ id: projectId });
  } catch (err) {
    res.status(500).json({ error: { message: 'Failed to create project' } });
  }
});
```

---

## 8. Implementation Phases

### Phase 1: Project Setup & Database (Day 1)

**Tasks:**
1. Initialize monorepo structure with root package.json
2. Set up Vite + React project in `/client`
3. Set up Express project in `/server`
4. Create SQLite database schema
5. Implement database connection with better-sqlite3
6. Add schema initialization on server start
7. Create basic server with health check endpoint
8. Configure CORS for development

**Deliverables:**
- Running Express server with SQLite connected
- Empty React app that loads
- Database schema created on startup

---

### Phase 2: Core API & Data Models (Day 2)

**Tasks:**
1. Implement Projects CRUD routes
2. Implement Contacts CRUD routes
3. Implement DataRequestItems CRUD routes
4. Implement ActivityLogs create route
5. Implement status change endpoint with auto-date logic
6. Add template population on project creation
7. Implement dashboard stats computation (SQL query)
8. Add error handling middleware

**Deliverables:**
- All API endpoints functional
- Template items auto-created on project creation
- Stats computed correctly

---

### Phase 3: Frontend Foundation (Day 3)

**Tasks:**
1. Set up Tailwind CSS
2. Create base UI components (Button, Input, Select, Table, Modal, Card, Badge)
3. Set up React Router
4. Create API client module
5. Create custom hooks for data fetching
6. Build basic page layouts/shells

**Deliverables:**
- Component library ready
- Routing working
- API client functional

---

### Phase 4: Dashboard Page (Day 4)

**Tasks:**
1. Build Dashboard page component
2. Implement projects table with computed columns
3. Add sorting functionality
4. Add filtering by category and status
5. Style status badges
6. Add link to project detail
7. Add "New Project" button

**Deliverables:**
- Fully functional dashboard
- All projects visible with stats
- Filtering and sorting working

---

### Phase 5: New Project Form (Day 4)

**Tasks:**
1. Build NewProject page component
2. Create form with validation
3. Add category dropdown with template preview
4. Implement form submission
5. Redirect to project detail on success

**Deliverables:**
- Working project creation flow
- Templates applied correctly

---

### Phase 6: Project Detail Page (Days 5-6)

**Tasks:**
1. Build ProjectDetail page component
2. Create project header with editable status
3. Build ContactList component with add/edit/delete
4. Build DataRequestTable grouped by wave
5. Implement inline status dropdown
6. Implement inline notes editing
7. Build ActivityLog component (expandable)
8. Add activity log entry functionality
9. Build AddItemModal for custom items
10. Build AddContactModal

**Deliverables:**
- Full project management interface
- All inline editing working
- Activity logs functional

---

### Phase 7: Client Export (Day 7)

**Tasks:**
1. Build ClientExport page component
2. Create print-friendly layout
3. Filter to only outstanding items
4. Group by wave
5. Add print styles (CSS @media print)
6. Test print to PDF functionality

**Deliverables:**
- Clean, professional export view
- Prints/exports to PDF correctly

---

### Phase 8: Polish & Deployment (Day 8)

**Tasks:**
1. Add loading states to all pages
2. Add error handling UI
3. Responsive design adjustments
4. Performance optimization (memo, useMemo where needed)
5. Create Railway deployment config
6. Create production build scripts
7. Write deployment documentation
8. Final testing

**Deliverables:**
- Production-ready application
- Deployed to Railway (or ready to deploy)

---

## 9. Technical Decisions & Rationale

### Why SQLite (better-sqlite3)?

| Consideration | Decision |
|---------------|----------|
| Simplicity | Single file, no separate database server |
| Performance | Synchronous API is actually faster for simple use cases |
| Deployment | Easy to deploy anywhere, no DB service needed |
| Concurrency | Single user = no concurrency concerns |
| Portability | Easy to backup (copy file), migrate |

### Why Not TypeScript?

For a small, single-developer project with straightforward data types:
- Faster initial development
- Simpler build configuration
- Types add overhead without proportional benefit for this scope
- Can add TypeScript later if needed

### Why Tailwind CSS?

| Benefit | Rationale |
|---------|-----------|
| Speed | Utility-first = fast UI development |
| Consistency | Built-in design system |
| No naming | No CSS class naming debates |
| Bundle size | PurgeCSS removes unused styles |
| Professional look | Easy to achieve clean, minimal aesthetic |

### Why Custom Hooks vs. React Query/SWR?

- Simpler for this use case
- No caching complexity needed (single user)
- Full control over refetch logic
- Less dependencies
- React Query is overkill for <10 endpoints

### API Design: REST vs. GraphQL

REST chosen because:
- Simpler for small API surface
- Natural fit for CRUD operations
- No learning curve
- Easy to test with curl/Postman

---

## 10. Deployment Configuration

### Railway Deployment

**railway.json:**
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "npm start",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

**Root package.json scripts:**
```json
{
  "scripts": {
    "dev": "concurrently \"npm run dev:server\" \"npm run dev:client\"",
    "dev:server": "cd server && npm run dev",
    "dev:client": "cd client && npm run dev",
    "build": "cd client && npm run build",
    "start": "cd server && npm start",
    "install:all": "npm install && cd client && npm install && cd ../server && npm install"
  }
}
```

### Production Server Configuration

```javascript
// server/src/index.js (production mode)
import express from 'express';
import path from 'path';

const app = express();

// API routes
app.use('/api', apiRouter);

// Serve static files from React build
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../client/dist')));

  // Handle React routing
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT);
```

### Environment Variables

```env
# .env.example
NODE_ENV=development
PORT=3001
DATABASE_PATH=./data/database.sqlite
```

### Local Development Setup

```bash
# Clone and install
git clone <repo>
cd data-request-tracker
npm run install:all

# Start development servers
npm run dev
# Client: http://localhost:5173
# Server: http://localhost:3001
```

---

## Appendix: File Count Estimates

| Directory | Files | Purpose |
|-----------|-------|---------|
| client/src/components/ui | 7 | Base UI primitives |
| client/src/components | 5 | Feature components |
| client/src/pages | 4 | Page components |
| client/src/hooks | 4 | Custom hooks |
| client/src/api | 1 | API client |
| client/src/utils | 2 | Utility functions |
| client/src | 3 | App, main, CSS |
| server/src/routes | 4 | API routes |
| server/src/db | 2 | Database setup |
| server/src/templates | 1 | Category templates |
| server/src | 2 | Server entry, middleware |
| **Total** | **~35** | |

---

## Summary

This plan outlines a straightforward, maintainable architecture for the Data Request Tracker. The key principles are:

1. **Simplicity over complexity** - No over-engineering with unnecessary abstractions
2. **Proven technologies** - React, Express, SQLite are battle-tested
3. **Fast development** - 8-day implementation timeline is achievable
4. **Easy deployment** - Single command deploy to Railway
5. **Maintainable** - Clear separation of concerns, conventional patterns

The biggest risks are:
- Scope creep (mitigate by sticking to the spec)
- UI polish taking longer than expected (mitigate with Tailwind)
- Edge cases in status/date logic (mitigate with thorough testing)

Next step: Begin Phase 1 implementation.
