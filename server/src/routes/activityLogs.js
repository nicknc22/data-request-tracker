import { Router } from 'express';
import { getDb } from '../db/index.js';

const router = Router();

// POST /data-requests/:itemId/activity-logs - Add activity log entry
router.post('/data-requests/:itemId/activity-logs', (req, res) => {
  const db = getDb();
  const { itemId } = req.params;
  const { entry } = req.body;

  if (!entry) {
    return res.status(400).json({ error: { message: 'Entry is required' } });
  }

  const item = db.prepare('SELECT id FROM data_request_items WHERE id = ?').get(itemId);
  if (!item) {
    return res.status(404).json({ error: { message: 'Data request item not found' } });
  }

  const result = db.prepare(
    'INSERT INTO activity_logs (data_request_item_id, entry) VALUES (?, ?)'
  ).run(itemId, entry);

  const log = db.prepare('SELECT * FROM activity_logs WHERE id = ?').get(result.lastInsertRowid);

  res.status(201).json({ activityLog: log });
});

export default router;
