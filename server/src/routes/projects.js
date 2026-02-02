import { Router } from 'express';
import { getDb } from '../db/index.js';
import { getTemplateItems } from '../templates/index.js';

const router = Router();

// GET /projects - List all projects with computed stats
router.get('/', (req, res) => {
  const db = getDb();

  const projects = db.prepare(`
    SELECT
      p.*,
      COUNT(dri.id) as total_items,
      SUM(CASE WHEN dri.status = 'Received' THEN 1 ELSE 0 END) as received_count,
      SUM(CASE WHEN dri.status = 'N/A' THEN 1 ELSE 0 END) as na_count,
      SUM(CASE
        WHEN dri.status IN ('Not Requested', 'Requested', 'Partial')
          AND dri.due_date IS NOT NULL
          AND dri.due_date < date('now')
        THEN 1 ELSE 0
      END) as overdue_count,
      MIN(CASE
        WHEN dri.status IN ('Not Requested', 'Requested', 'Partial')
        THEN dri.due_date
      END) as oldest_outstanding_date
    FROM projects p
    LEFT JOIN data_request_items dri ON p.id = dri.project_id
    GROUP BY p.id
    ORDER BY p.updated_date DESC
  `).all();

  const result = projects.map(p => ({
    id: p.id,
    name: p.name,
    client: p.client,
    category: p.category,
    status: p.status,
    created_date: p.created_date,
    updated_date: p.updated_date,
    stats: {
      total_items: p.total_items || 0,
      received_count: p.received_count || 0,
      na_count: p.na_count || 0,
      percent_complete: p.total_items - p.na_count > 0
        ? Math.round((p.received_count / (p.total_items - p.na_count)) * 100 * 10) / 10
        : 0,
      overdue_count: p.overdue_count || 0,
      oldest_outstanding_date: p.oldest_outstanding_date,
    },
  }));

  res.json({ projects: result });
});

// GET /projects/:id - Get single project with contacts and data requests
router.get('/:id', (req, res) => {
  const db = getDb();
  const { id } = req.params;

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);

  if (!project) {
    return res.status(404).json({ error: { message: 'Project not found' } });
  }

  const contacts = db.prepare('SELECT * FROM contacts WHERE project_id = ?').all(id);

  const dataRequestItems = db.prepare(`
    SELECT
      dri.*,
      c.name as assigned_contact_name
    FROM data_request_items dri
    LEFT JOIN contacts c ON dri.assigned_contact_id = c.id
    WHERE dri.project_id = ?
    ORDER BY dri.wave, dri.id
  `).all(id);

  // Get activity logs for all items
  const itemIds = dataRequestItems.map(item => item.id);
  let activityLogs = [];

  if (itemIds.length > 0) {
    activityLogs = db.prepare(`
      SELECT * FROM activity_logs
      WHERE data_request_item_id IN (${itemIds.map(() => '?').join(',')})
      ORDER BY created_date DESC
    `).all(...itemIds);
  }

  // Attach activity logs to their items
  const itemsWithLogs = dataRequestItems.map(item => ({
    ...item,
    activity_logs: activityLogs.filter(log => log.data_request_item_id === item.id),
  }));

  res.json({
    project,
    contacts,
    dataRequestItems: itemsWithLogs,
  });
});

// POST /projects - Create new project
router.post('/', (req, res) => {
  const db = getDb();
  const { name, client, category } = req.body;

  if (!name || !client || !category) {
    return res.status(400).json({
      error: { message: 'Name, client, and category are required' },
    });
  }

  const validCategories = ['IT', 'Telecom', 'PBM', 'Other'];
  if (!validCategories.includes(category)) {
    return res.status(400).json({
      error: { message: 'Invalid category' },
    });
  }

  const projectResult = db.prepare(
    'INSERT INTO projects (name, client, category) VALUES (?, ?, ?)'
  ).run(name, client, category);

  const projectId = projectResult.lastInsertRowid;

  // Auto-populate template items
  const templateItems = getTemplateItems(category);
  const insertItem = db.prepare(
    'INSERT INTO data_request_items (project_id, description, wave) VALUES (?, ?, ?)'
  );

  for (const item of templateItems) {
    insertItem.run(projectId, item.description, item.wave);
  }

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);

  res.status(201).json({ project });
});

// PUT /projects/:id - Update project
router.put('/:id', (req, res) => {
  const db = getDb();
  const { id } = req.params;
  const { name, client, category, status } = req.body;

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: { message: 'Project not found' } });
  }

  const updates = [];
  const values = [];

  if (name !== undefined) {
    updates.push('name = ?');
    values.push(name);
  }
  if (client !== undefined) {
    updates.push('client = ?');
    values.push(client);
  }
  if (category !== undefined) {
    const validCategories = ['IT', 'Telecom', 'PBM', 'Other'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ error: { message: 'Invalid category' } });
    }
    updates.push('category = ?');
    values.push(category);
  }
  if (status !== undefined) {
    const validStatuses = ['Active', 'Complete'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: { message: 'Invalid status' } });
    }
    updates.push('status = ?');
    values.push(status);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: { message: 'No fields to update' } });
  }

  updates.push('updated_date = CURRENT_TIMESTAMP');
  values.push(id);

  db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  res.json({ project });
});

// DELETE /projects/:id - Delete project
router.delete('/:id', (req, res) => {
  const db = getDb();
  const { id } = req.params;

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: { message: 'Project not found' } });
  }

  db.prepare('DELETE FROM projects WHERE id = ?').run(id);

  res.json({ success: true });
});

// GET /projects/:id/export - Get export data for client checklist
router.get('/:id/export', (req, res) => {
  const db = getDb();
  const { id } = req.params;

  const project = db.prepare('SELECT name, client FROM projects WHERE id = ?').get(id);

  if (!project) {
    return res.status(404).json({ error: { message: 'Project not found' } });
  }

  const items = db.prepare(`
    SELECT
      dri.description,
      dri.wave,
      dri.status,
      dri.due_date,
      c.name as assigned_contact_name
    FROM data_request_items dri
    LEFT JOIN contacts c ON dri.assigned_contact_id = c.id
    WHERE dri.project_id = ?
      AND dri.status IN ('Not Requested', 'Requested', 'Partial')
    ORDER BY dri.wave, dri.id
  `).all(id);

  // Group by wave
  const waves = {};
  for (const item of items) {
    if (!waves[item.wave]) {
      waves[item.wave] = [];
    }
    waves[item.wave].push({
      description: item.description,
      assigned_contact_name: item.assigned_contact_name,
      due_date: item.due_date,
      status: item.status,
    });
  }

  res.json({ project, waves });
});

export default router;
