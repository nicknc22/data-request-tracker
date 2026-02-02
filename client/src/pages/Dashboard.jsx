import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useProjects } from '../hooks/useProjects';
import { Card } from '../components/ui/Card';
import { StatusBadge, CategoryBadge } from '../components/ui/Badge';
import { Select } from '../components/ui/Select';
import { formatDate } from '../utils/dates';

export function Dashboard() {
  const { projects, loading, error } = useProjects();
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [sortConfig, setSortConfig] = useState({ key: 'updated_date', direction: 'desc' });

  const filteredAndSortedProjects = useMemo(() => {
    let filtered = projects;

    if (categoryFilter) {
      filtered = filtered.filter(p => p.category === categoryFilter);
    }
    if (statusFilter) {
      filtered = filtered.filter(p => p.status === statusFilter);
    }

    return [...filtered].sort((a, b) => {
      let aVal, bVal;

      switch (sortConfig.key) {
        case 'name':
        case 'client':
        case 'category':
          aVal = a[sortConfig.key].toLowerCase();
          bVal = b[sortConfig.key].toLowerCase();
          break;
        case 'percent_complete':
        case 'overdue_count':
          aVal = a.stats[sortConfig.key];
          bVal = b.stats[sortConfig.key];
          break;
        case 'oldest_outstanding_date':
          aVal = a.stats[sortConfig.key] || '9999-99-99';
          bVal = b.stats[sortConfig.key] || '9999-99-99';
          break;
        default:
          aVal = a[sortConfig.key];
          bVal = b[sortConfig.key];
      }

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [projects, categoryFilter, statusFilter, sortConfig]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const SortHeader = ({ sortKey, children }) => (
    <th
      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
      onClick={() => handleSort(sortKey)}
    >
      <div className="flex items-center gap-1">
        {children}
        {sortConfig.key === sortKey && (
          <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
        )}
      </div>
    </th>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading projects...</div>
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

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Projects</h1>
        <div className="flex items-center gap-3">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'Active', label: 'Active' },
              { value: 'Complete', label: 'Complete' },
            ]}
            className="w-36"
          />
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { value: '', label: 'All Categories' },
              { value: 'IT', label: 'IT' },
              { value: 'Telecom', label: 'Telecom' },
              { value: 'PBM', label: 'PBM' },
              { value: 'Other', label: 'Other' },
            ]}
            className="w-40"
          />
        </div>
      </div>

      {filteredAndSortedProjects.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-gray-500 mb-4">No projects found</p>
          <Link
            to="/projects/new"
            className="text-teal-600 hover:text-teal-700 font-medium"
          >
            Create your first project
          </Link>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <SortHeader sortKey="name">Project</SortHeader>
                  <SortHeader sortKey="client">Client</SortHeader>
                  <SortHeader sortKey="category">Category</SortHeader>
                  <SortHeader sortKey="percent_complete">% Complete</SortHeader>
                  <SortHeader sortKey="overdue_count">Overdue</SortHeader>
                  <SortHeader sortKey="oldest_outstanding_date">Next Due</SortHeader>
                  <SortHeader sortKey="updated_date">Updated</SortHeader>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAndSortedProjects.map((project) => (
                  <tr
                    key={project.id}
                    className="hover:bg-gray-50 cursor-pointer"
                    onClick={() => window.location.href = `/projects/${project.id}`}
                  >
                    <td className="px-4 py-3">
                      <Link
                        to={`/projects/${project.id}`}
                        className="text-teal-600 hover:text-teal-700 font-medium"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {project.name}
                      </Link>
                      {project.status === 'Complete' && (
                        <StatusBadge status="Received" />
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{project.client}</td>
                    <td className="px-4 py-3">
                      <CategoryBadge category={project.category} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-teal-500 h-2 rounded-full"
                            style={{ width: `${Math.min(project.stats.percent_complete, 100)}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600">
                          {project.stats.percent_complete}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {project.stats.overdue_count > 0 ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                          {project.stats.overdue_count}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {project.stats.oldest_outstanding_date
                        ? formatDate(project.stats.oldest_outstanding_date)
                        : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {formatDate(project.updated_date)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
