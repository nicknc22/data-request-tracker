import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useProject } from '../hooks/useProject';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge, CategoryBadge } from '../components/ui/Badge';
import { Input, Textarea } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { formatDate, formatDateTime, isOverdue, toInputDate } from '../utils/dates';

const STATUS_OPTIONS = [
  { value: 'Not Requested', label: 'Not Requested' },
  { value: 'Requested', label: 'Requested' },
  { value: 'Partial', label: 'Partial' },
  { value: 'Received', label: 'Received' },
  { value: 'N/A', label: 'N/A' },
];

const WAVE_OPTIONS = [
  { value: '1', label: 'Wave 1' },
  { value: '2', label: 'Wave 2' },
  { value: '3', label: 'Wave 3' },
  { value: '4', label: 'Wave 4' },
];

export function ProjectDetail() {
  const { id } = useParams();
  const {
    project,
    contacts,
    dataRequestItems,
    loading,
    error,
    updateStatus,
    updateItem,
    addActivityLog,
    addContact,
    updateContact,
    deleteContact,
    addDataRequest,
    deleteDataRequest,
    updateProject,
  } = useProject(id);

  const [expandedItems, setExpandedItems] = useState(new Set());
  const [editingNotes, setEditingNotes] = useState(null);
  const [notesValue, setNotesValue] = useState('');
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showAddContactModal, setShowAddContactModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(null);
  const [activityEntry, setActivityEntry] = useState('');
  const [newItem, setNewItem] = useState({ description: '', wave: '1', due_date: '' });
  const [newContact, setNewContact] = useState({ name: '', email: '', role_title: '', linkedin_url: '' });

  const toggleExpand = (itemId) => {
    setExpandedItems(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const handleStatusChange = async (itemId, newStatus) => {
    try {
      await updateStatus(itemId, newStatus);
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    }
  };

  const handleNotesEdit = (item) => {
    setEditingNotes(item.id);
    setNotesValue(item.notes || '');
  };

  const handleNotesSave = async (itemId) => {
    try {
      await updateItem(itemId, { notes: notesValue });
      setEditingNotes(null);
    } catch (err) {
      alert('Failed to save notes: ' + err.message);
    }
  };

  const handleAddActivityLog = async () => {
    if (!activityEntry.trim()) return;
    try {
      await addActivityLog(showActivityModal, activityEntry);
      setActivityEntry('');
      setShowActivityModal(null);
    } catch (err) {
      alert('Failed to add activity: ' + err.message);
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    try {
      await addDataRequest(newItem);
      setNewItem({ description: '', wave: '1', due_date: '' });
      setShowAddItemModal(false);
    } catch (err) {
      alert('Failed to add item: ' + err.message);
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      await addContact(newContact);
      setNewContact({ name: '', email: '', role_title: '', linkedin_url: '' });
      setShowAddContactModal(false);
    } catch (err) {
      alert('Failed to add contact: ' + err.message);
    }
  };

  const handleAssignContact = async (itemId, contactId) => {
    try {
      await updateItem(itemId, { assigned_contact_id: contactId || null });
    } catch (err) {
      alert('Failed to assign contact: ' + err.message);
    }
  };

  const handleDueDateChange = async (itemId, dueDate) => {
    try {
      await updateItem(itemId, { due_date: dueDate || null });
    } catch (err) {
      alert('Failed to update due date: ' + err.message);
    }
  };

  const handleStatusToggle = async () => {
    const newStatus = project.status === 'Active' ? 'Complete' : 'Active';
    try {
      await updateProject({ status: newStatus });
    } catch (err) {
      alert('Failed to update project status: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading project...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Project not found</div>
      </div>
    );
  }

  // Group items by wave
  const itemsByWave = dataRequestItems.reduce((acc, item) => {
    if (!acc[item.wave]) acc[item.wave] = [];
    acc[item.wave].push(item);
    return acc;
  }, {});

  const contactOptions = [
    { value: '', label: 'Unassigned' },
    ...contacts.map(c => ({ value: c.id.toString(), label: c.name })),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-semibold text-gray-900">{project.name}</h1>
            <CategoryBadge category={project.category} />
            <button
              onClick={handleStatusToggle}
              className={`px-2 py-1 rounded text-xs font-medium ${
                project.status === 'Active'
                  ? 'bg-green-100 text-green-700 hover:bg-green-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {project.status}
            </button>
          </div>
          <p className="text-gray-600">{project.client}</p>
        </div>
        <div className="flex gap-2">
          <Link to={`/projects/${id}/export`}>
            <Button variant="secondary">Export Checklist</Button>
          </Link>
        </div>
      </div>

      {/* Contacts */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="text-lg font-medium">Contacts</h2>
          <Button size="sm" variant="secondary" onClick={() => setShowAddContactModal(true)}>
            Add Contact
          </Button>
        </CardHeader>
        <CardContent>
          {contacts.length === 0 ? (
            <p className="text-gray-500 text-sm">No contacts added yet</p>
          ) : (
            <div className="flex flex-wrap gap-4">
              {contacts.map((contact) => (
                <div key={contact.id} className="flex items-center gap-3 bg-gray-50 rounded-lg px-4 py-2">
                  <div>
                    <p className="font-medium text-sm">{contact.name}</p>
                    {contact.role_title && (
                      <p className="text-xs text-gray-500">{contact.role_title}</p>
                    )}
                    {contact.email && (
                      <p className="text-xs text-gray-500">{contact.email}</p>
                    )}
                    {contact.linkedin_url && (
                      <a
                        href={contact.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                      >
                        LinkedIn
                      </a>
                    )}
                  </div>
                  <button
                    onClick={() => deleteContact(contact.id)}
                    className="text-gray-400 hover:text-red-500 text-sm"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Data Request Items by Wave */}
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium">Data Requests</h2>
        <Button size="sm" onClick={() => setShowAddItemModal(true)}>
          Add Item
        </Button>
      </div>

      {[1, 2, 3, 4].map((wave) => {
        const items = itemsByWave[wave];
        if (!items || items.length === 0) return null;

        return (
          <Card key={wave}>
            <CardHeader className="bg-gray-50">
              <h3 className="font-medium">Wave {wave}</h3>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase w-1/3">Description</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Requested</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Due</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Received</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Notes</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase w-24">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {items.map((item) => (
                    <>
                      <tr key={item.id} className={isOverdue(item.due_date, item.status) ? 'bg-red-50' : ''}>
                        <td className="px-4 py-3 text-sm">{item.description}</td>
                        <td className="px-4 py-3">
                          <select
                            value={item.assigned_contact_id || ''}
                            onChange={(e) => handleAssignContact(item.id, e.target.value)}
                            className="text-xs border rounded px-2 py-1 bg-white"
                          >
                            {contactOptions.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={item.status}
                            onChange={(e) => handleStatusChange(item.id, e.target.value)}
                            className="text-xs border rounded px-2 py-1 bg-white"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600">
                          {item.requested_date ? formatDate(item.requested_date) : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="date"
                            value={toInputDate(item.due_date)}
                            onChange={(e) => handleDueDateChange(item.id, e.target.value)}
                            className="text-xs border rounded px-2 py-1"
                          />
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600">
                          {item.received_date ? formatDate(item.received_date) : '-'}
                        </td>
                        <td className="px-4 py-3">
                          {editingNotes === item.id ? (
                            <div className="flex gap-1">
                              <input
                                type="text"
                                value={notesValue}
                                onChange={(e) => setNotesValue(e.target.value)}
                                className="text-xs border rounded px-2 py-1 w-32"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleNotesSave(item.id);
                                  if (e.key === 'Escape') setEditingNotes(null);
                                }}
                              />
                              <button
                                onClick={() => handleNotesSave(item.id)}
                                className="text-teal-600 text-xs"
                              >
                                ✓
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleNotesEdit(item)}
                              className="text-xs text-gray-600 hover:text-gray-900 text-left max-w-32 truncate block"
                            >
                              {item.notes || <span className="text-gray-400">Add note...</span>}
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button
                              onClick={() => toggleExpand(item.id)}
                              className="text-xs text-gray-500 hover:text-gray-700"
                              title="Activity log"
                            >
                              {item.activity_logs?.length || 0} logs
                            </button>
                            <button
                              onClick={() => setShowActivityModal(item.id)}
                              className="text-xs text-teal-600 hover:text-teal-700"
                            >
                              + Add
                            </button>
                          </div>
                        </td>
                      </tr>
                      {expandedItems.has(item.id) && item.activity_logs?.length > 0 && (
                        <tr key={`${item.id}-logs`}>
                          <td colSpan="8" className="px-4 py-2 bg-gray-50">
                            <div className="space-y-1 ml-4">
                              {item.activity_logs.map((log) => (
                                <div key={log.id} className="text-xs text-gray-600">
                                  <span className="text-gray-400">{formatDateTime(log.created_date)}</span>
                                  {' — '}
                                  {log.entry}
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        );
      })}

      {/* Add Item Modal */}
      <Modal
        isOpen={showAddItemModal}
        onClose={() => setShowAddItemModal(false)}
        title="Add Data Request Item"
      >
        <form onSubmit={handleAddItem} className="space-y-4">
          <Textarea
            label="Description"
            value={newItem.description}
            onChange={(e) => setNewItem(prev => ({ ...prev, description: e.target.value }))}
            required
            rows={2}
          />
          <Select
            label="Wave"
            value={newItem.wave}
            onChange={(e) => setNewItem(prev => ({ ...prev, wave: e.target.value }))}
            options={WAVE_OPTIONS}
          />
          <Input
            label="Due Date"
            type="date"
            value={newItem.due_date}
            onChange={(e) => setNewItem(prev => ({ ...prev, due_date: e.target.value }))}
          />
          <div className="flex gap-2 pt-2">
            <Button type="submit">Add Item</Button>
            <Button type="button" variant="secondary" onClick={() => setShowAddItemModal(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Contact Modal */}
      <Modal
        isOpen={showAddContactModal}
        onClose={() => setShowAddContactModal(false)}
        title="Add Contact"
      >
        <form onSubmit={handleAddContact} className="space-y-4">
          <Input
            label="Name"
            value={newContact.name}
            onChange={(e) => setNewContact(prev => ({ ...prev, name: e.target.value }))}
            required
          />
          <Input
            label="Email"
            type="email"
            value={newContact.email}
            onChange={(e) => setNewContact(prev => ({ ...prev, email: e.target.value }))}
          />
          <Input
            label="Role/Title"
            value={newContact.role_title}
            onChange={(e) => setNewContact(prev => ({ ...prev, role_title: e.target.value }))}
          />
          <Input
            label="LinkedIn Profile"
            type="url"
            value={newContact.linkedin_url}
            onChange={(e) => setNewContact(prev => ({ ...prev, linkedin_url: e.target.value }))}
            placeholder="https://linkedin.com/in/username"
          />
          <div className="flex gap-2 pt-2">
            <Button type="submit">Add Contact</Button>
            <Button type="button" variant="secondary" onClick={() => setShowAddContactModal(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Activity Modal */}
      <Modal
        isOpen={showActivityModal !== null}
        onClose={() => setShowActivityModal(null)}
        title="Add Activity Log"
      >
        <div className="space-y-4">
          <Textarea
            label="Activity Entry"
            value={activityEntry}
            onChange={(e) => setActivityEntry(e.target.value)}
            placeholder="e.g., Requested via email, Follow-up sent..."
            rows={3}
          />
          <div className="flex gap-2">
            <Button onClick={handleAddActivityLog}>Add Entry</Button>
            <Button variant="secondary" onClick={() => setShowActivityModal(null)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
