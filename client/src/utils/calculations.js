export function calculatePercentComplete(items) {
  if (!items || items.length === 0) return 0;

  const receivedCount = items.filter(item => item.status === 'Received').length;
  const naCount = items.filter(item => item.status === 'N/A').length;
  const total = items.length - naCount;

  if (total === 0) return 0;
  return Math.round((receivedCount / total) * 100 * 10) / 10;
}

export function countOverdue(items) {
  if (!items) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return items.filter(item => {
    if (!item.due_date) return false;
    if (!['Not Requested', 'Requested', 'Partial'].includes(item.status)) return false;
    const due = new Date(item.due_date);
    return due < today;
  }).length;
}

export function getOldestOutstandingDate(items) {
  if (!items) return null;

  const outstandingDates = items
    .filter(item => ['Not Requested', 'Requested', 'Partial'].includes(item.status) && item.due_date)
    .map(item => item.due_date)
    .sort();

  return outstandingDates[0] || null;
}
