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
    linkedin_url TEXT,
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
