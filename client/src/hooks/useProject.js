import { useState, useEffect, useCallback } from 'react';
import { api } from '../api';

export function useProject(projectId) {
  const [project, setProject] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [dataRequestItems, setDataRequestItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProject = useCallback(async () => {
    if (!projectId) return;

    try {
      setLoading(true);
      setError(null);
      const response = await api.getProject(projectId);
      setProject(response.project);
      setContacts(response.contacts);
      setDataRequestItems(response.dataRequestItems);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  const updateStatus = useCallback(async (itemId, newStatus) => {
    // Optimistic update
    setDataRequestItems(prev =>
      prev.map(item => {
        if (item.id !== itemId) return item;
        const updates = { status: newStatus };
        if (newStatus === 'Received' && !item.received_date) {
          updates.received_date = new Date().toISOString().split('T')[0];
        }
        if (newStatus === 'Requested' && !item.requested_date) {
          updates.requested_date = new Date().toISOString().split('T')[0];
        }
        return { ...item, ...updates };
      })
    );

    try {
      await api.updateDataRequestStatus(itemId, newStatus);
    } catch (err) {
      // Revert on error
      fetchProject();
      throw err;
    }
  }, [fetchProject]);

  const updateItem = useCallback(async (itemId, data) => {
    const response = await api.updateDataRequest(itemId, data);
    setDataRequestItems(prev =>
      prev.map(item => item.id === itemId ? { ...item, ...response.dataRequestItem } : item)
    );
    return response.dataRequestItem;
  }, []);

  const addActivityLog = useCallback(async (itemId, entry) => {
    const response = await api.createActivityLog(itemId, entry);
    setDataRequestItems(prev =>
      prev.map(item => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          activity_logs: [response.activityLog, ...item.activity_logs],
        };
      })
    );
    return response.activityLog;
  }, []);

  const addContact = useCallback(async (data) => {
    const response = await api.createContact(projectId, data);
    setContacts(prev => [...prev, response.contact]);
    return response.contact;
  }, [projectId]);

  const updateContact = useCallback(async (contactId, data) => {
    const response = await api.updateContact(contactId, data);
    setContacts(prev =>
      prev.map(c => c.id === contactId ? response.contact : c)
    );
    return response.contact;
  }, []);

  const deleteContact = useCallback(async (contactId) => {
    await api.deleteContact(contactId);
    setContacts(prev => prev.filter(c => c.id !== contactId));
  }, []);

  const addDataRequest = useCallback(async (data) => {
    const response = await api.createDataRequest(projectId, data);
    setDataRequestItems(prev => [...prev, { ...response.dataRequestItem, activity_logs: [] }]);
    return response.dataRequestItem;
  }, [projectId]);

  const deleteDataRequest = useCallback(async (itemId) => {
    await api.deleteDataRequest(itemId);
    setDataRequestItems(prev => prev.filter(item => item.id !== itemId));
  }, []);

  const updateProject = useCallback(async (data) => {
    const response = await api.updateProject(projectId, data);
    setProject(response.project);
    return response.project;
  }, [projectId]);

  return {
    project,
    contacts,
    dataRequestItems,
    loading,
    error,
    refetch: fetchProject,
    updateStatus,
    updateItem,
    addActivityLog,
    addContact,
    updateContact,
    deleteContact,
    addDataRequest,
    deleteDataRequest,
    updateProject,
  };
}
