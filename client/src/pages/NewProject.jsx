import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';

const TEMPLATE_PREVIEW = {
  IT: {
    wave1: [
      'Current contract(s)',
      'Current pricing schedule',
      'Annual spend summary (last 12 months)',
      'Vendor contact information',
      'Software license counts and types',
      'License renewal dates',
      'Infrastructure specifications',
    ],
    wave2: [
      'Last 12 months of invoices',
      'Usage/volume data (last 12 months)',
      'Service inventory / asset list',
      'Support ticket volume / SLA performance data',
      'User count by location',
    ],
  },
  Telecom: {
    wave1: [
      'Current contract(s)',
      'Current pricing schedule',
      'Annual spend summary (last 12 months)',
      'Vendor contact information',
      'Circuit/line inventory',
      'Current carrier contracts by location',
    ],
    wave2: [
      'Last 12 months of invoices',
      'Usage/volume data (last 12 months)',
      'Service inventory / asset list',
      'Call volume data (last 12 months)',
      'Mobile device inventory',
      'International usage data',
    ],
  },
  PBM: {
    wave1: [
      'Current contract(s)',
      'Current pricing schedule',
      'Annual spend summary (last 12 months)',
      'Vendor contact information',
      'Pharmacy claims data (last 12 months)',
      'Current formulary',
      'Employee census file',
      'Plan design documents',
    ],
    wave2: [
      'Last 12 months of invoices',
      'Usage/volume data (last 12 months)',
      'Service inventory / asset list',
      'Rebate schedule / rebate reconciliation reports',
      'Specialty pharmacy carve-out details',
      'Mail order utilization data',
      'Clinical program descriptions',
    ],
  },
  Other: {
    wave1: [
      'Current contract(s)',
      'Current pricing schedule',
      'Annual spend summary (last 12 months)',
      'Vendor contact information',
    ],
    wave2: [
      'Last 12 months of invoices',
      'Usage/volume data (last 12 months)',
      'Service inventory / asset list',
    ],
  },
};

export function NewProject() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    client: '',
    category: 'IT',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await api.createProject(formData);
      navigate(`/projects/${response.project.id}`);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const preview = TEMPLATE_PREVIEW[formData.category];

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Create New Project</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-medium">Project Details</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Project Name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., IT Infrastructure Review 2024"
                required
              />
              <Input
                label="Client Name"
                value={formData.client}
                onChange={(e) => setFormData(prev => ({ ...prev, client: e.target.value }))}
                placeholder="e.g., Acme Corporation"
                required
              />
              <Select
                label="Category"
                value={formData.category}
                onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                options={[
                  { value: 'IT', label: 'IT' },
                  { value: 'Telecom', label: 'Telecom' },
                  { value: 'PBM', label: 'PBM' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
              {error && (
                <p className="text-sm text-red-600">{error}</p>
              )}
              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Project'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigate('/')}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-medium">Template Preview</h2>
            <p className="text-sm text-gray-500 mt-1">
              These data request items will be auto-created
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Wave 1</h3>
              <ul className="space-y-1">
                {preview.wave1.map((item, i) => (
                  <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                    <span className="text-teal-500">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Wave 2</h3>
              <ul className="space-y-1">
                {preview.wave2.map((item, i) => (
                  <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                    <span className="text-teal-500">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
