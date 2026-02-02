import { Router } from 'express';
import { getDb } from '../db/index.js';

const router = Router();

// POST /projects/:projectId/data-requests - Add custom data request item
router.post('/projects/:projectId/data-requests', (req, res) => {
  const db = getDb();
  const { projectId } = req.params;
  const { description, wave, assigned_contact_id, due_date, notes } = req.body;

  if (!description) {
    return res.status(400).json({ error: { message: 'Description is required' } });
  }

  const validWaves = [1, 2, 3, 4];
  const waveNum = parseInt(wave) || 1;
  if (!validWaves.includes(waveNum)) {
    return res.status(400).json({ error: { message: 'Wave must be 1, 2, 3, or 4' } });
  }

  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId);
  if (!project) {
    return res.status(404).json({ error: { message: 'Project not found' } });
  }

  // Validate contact if provided
  if (assigned_contact_id) {
    const contact = db.prepare('SELECT id FROM contacts WHERE id = ? AND project_id = ?')
      .get(assigned_contact_id, projectId);
    if (!contact) {
      return res.status(400).json({ error: { message: 'Invalid contact for this project' } });
    }
  }

  const result = db.prepare(`
    INSERT INTO data_request_items (project_id, description, wave, assigned_contact_id, due_date, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(projectId, description, waveNum, assigned_contact_id || null, due_date || null, notes || null);

  const item = db.prepare('SELECT * FROM data_request_items WHERE id = ?').get(result.lastInsertRowid);

  res.status(201).json({ dataRequestItem: item });
});

// PUT /data-requests/:id - Update data request item
router.put('/data-requests/:id', (req, res) => {
  const db = getDb();
  const { id } = req.params;
  const { description, wave, assigned_contact_id, status, due_date, notes } = req.body;

  const existing = db.prepare('SELECT * FROM data_request_items WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: { message: 'Data request item not found' } });
  }

  const updates = [];
  const values = [];

  if (description !== undefined) {
    if (!description) {
      return res.status(400).json({ error: { message: 'Description cannot be empty' } });
    }
    updates.push('description = ?');
    values.push(description);
  }

  if (wave !== undefined) {
    const validWaves = [1, 2, 3, 4];
    const waveNum = parseInt(wave);
    if (!validWaves.includes(waveNum)) {
      return res.status(400).json({ error: { message: 'Wave must be 1, 2, 3, or 4' } });
    }
    updates.push('wave = ?');
    values.push(waveNum);
  }

  if (assigned_contact_id !== undefined) {
    if (assigned_contact_id) {
      const contact = db.prepare('SELECT id FROM contacts WHERE id = ? AND project_id = ?')
        .get(assigned_contact_id, existing.project_id);
      if (!contact) {
        return res.status(400).json({ error: { message: 'Invalid contact for this project' } });
      }
    }
    updates.push('assigned_contact_id = ?');
    values.push(assigned_contact_id || null);
  }

  if (status !== undefined) {
    const validStatuses = ['Not Requested', 'Requested', 'Partial', 'Received', 'N/A'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: { message: 'Invalid status' } });
    }
    updates.push('status = ?');
    values.push(status);

    // Auto-set dates based on status
    if (status === 'Received' && !existing.received_date) {
      updates.push('received_date = date("now")');
    }
    if (status === 'Requested' && !existing.requested_date) {
      updates.push('requested_date = date("now")');
    }
  }

  if (due_date !== undefined) {
    updates.push('due_date = ?');
    values.push(due_date || null);
  }

  if (notes !== undefined) {
    updates.push('notes = ?');
    values.push(notes || null);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: { message: 'No fields to update' } });
  }

  updates.push('updated_date = CURRENT_TIMESTAMP');
  values.push(id);

  db.prepare(`UPDATE data_request_items SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  const item = db.prepare(`
    SELECT dri.*, c.name as assigned_contact_name
    FROM data_request_items dri
    LEFT JOIN contacts c ON dri.assigned_contact_id = c.id
    WHERE dri.id = ?
  `).get(id);

  res.json({ dataRequestItem: item });
});

// PATCH /data-requests/:id/status - Quick status update
router.patch('/data-requests/:id/status', (req, res) => {
  const db = getDb();
  const { id } = req.params;
  const { status } = req.body;

  const existing = db.prepare('SELECT * FROM data_request_items WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: { message: 'Data request item not found' } });
  }

  const validStatuses = ['Not Requested', 'Requested', 'Partial', 'Received', 'N/A'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: { message: 'Invalid status' } });
  }

  const updates = ['status = ?', 'updated_date = CURRENT_TIMESTAMP'];
  const values = [status];

  // Auto-set dates based on status
  if (status === 'Received' && !existing.received_date) {
    updates.push('received_date = date("now")');
  }
  if (status === 'Requested' && !existing.requested_date) {
    updates.push('requested_date = date("now")');
  }

  values.push(id);
  db.prepare(`UPDATE data_request_items SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  const item = db.prepare('SELECT * FROM data_request_items WHERE id = ?').get(id);

  res.json({
    id: item.id,
    status: item.status,
    requested_date: item.requested_date,
    received_date: item.received_date,
    updated_date: item.updated_date,
  });
});

// DELETE /data-requests/:id - Delete data request item
router.delete('/data-requests/:id', (req, res) => {
  const db = getDb();
  const { id } = req.params;

  const existing = db.prepare('SELECT * FROM data_request_items WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: { message: 'Data request item not found' } });
  }

  db.prepare('DELETE FROM data_request_items WHERE id = ?').run(id);

  res.json({ success: true });
});

export default router;
