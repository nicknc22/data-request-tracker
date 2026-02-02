import { Router } from 'express';
import { getDb } from '../db/index.js';

const router = Router();

// POST /projects/:projectId/contacts - Add contact to project
router.post('/projects/:projectId/contacts', (req, res) => {
  const db = getDb();
  const { projectId } = req.params;
  const { name, email, role_title, linkedin_url } = req.body;

  if (!name) {
    return res.status(400).json({ error: { message: 'Name is required' } });
  }

  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId);
  if (!project) {
    return res.status(404).json({ error: { message: 'Project not found' } });
  }

  const result = db.prepare(
    'INSERT INTO contacts (project_id, name, email, role_title, linkedin_url) VALUES (?, ?, ?, ?, ?)'
  ).run(projectId, name, email || null, role_title || null, linkedin_url || null);

  const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(result.lastInsertRowid);

  res.status(201).json({ contact });
});

// PUT /contacts/:id - Update contact
router.put('/contacts/:id', (req, res) => {
  const db = getDb();
  const { id } = req.params;
  const { name, email, role_title, linkedin_url } = req.body;

  const existing = db.prepare('SELECT * FROM contacts WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: { message: 'Contact not found' } });
  }

  const updates = [];
  const values = [];

  if (name !== undefined) {
    if (!name) {
      return res.status(400).json({ error: { message: 'Name cannot be empty' } });
    }
    updates.push('name = ?');
    values.push(name);
  }
  if (email !== undefined) {
    updates.push('email = ?');
    values.push(email || null);
  }
  if (role_title !== undefined) {
    updates.push('role_title = ?');
    values.push(role_title || null);
  }
  if (linkedin_url !== undefined) {
    updates.push('linkedin_url = ?');
    values.push(linkedin_url || null);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: { message: 'No fields to update' } });
  }

  values.push(id);
  db.prepare(`UPDATE contacts SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(id);
  res.json({ contact });
});

// DELETE /contacts/:id - Delete contact
router.delete('/contacts/:id', (req, res) => {
  const db = getDb();
  const { id } = req.params;

  const existing = db.prepare('SELECT * FROM contacts WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: { message: 'Contact not found' } });
  }

  db.prepare('DELETE FROM contacts WHERE id = ?').run(id);

  res.json({ success: true });
});

export default router;
