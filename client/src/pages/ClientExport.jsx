import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import { Button } from '../components/ui/Button';
import { formatDate } from '../utils/dates';

export function ClientExport() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchExportData = async () => {
      try {
        const response = await api.getExportData(id);
        setData(response);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchExportData();
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading...</div>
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

  const waves = data?.waves || {};
  const hasItems = Object.keys(waves).some(wave => waves[wave]?.length > 0);

  return (
    <div>
      {/* Print controls - hidden when printing */}
      <div className="no-print mb-6 flex items-center justify-between">
        <Link to={`/projects/${id}`} className="text-teal-600 hover:text-teal-700">
          ← Back to Project
        </Link>
        <Button onClick={handlePrint}>Print / Save as PDF</Button>
      </div>

      {/* Printable content */}
      <div className="bg-white rounded-lg shadow-sm p-8 print:shadow-none print:p-0">
        {/* Header */}
        <div className="border-b-2 border-gray-200 pb-4 mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{data?.project?.name}</h1>
          <p className="text-lg text-gray-600 mt-1">{data?.project?.client}</p>
          <p className="text-sm text-gray-500 mt-2">
            Data Request Checklist — Generated {formatDate(new Date().toISOString())}
          </p>
        </div>

        {!hasItems ? (
          <p className="text-gray-500 text-center py-8">
            No outstanding items to display. All items have been received or marked as N/A.
          </p>
        ) : (
          <div className="space-y-8">
            {[1, 2, 3, 4].map((wave) => {
              const items = waves[wave];
              if (!items || items.length === 0) return null;

              return (
                <div key={wave}>
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
                    Wave {wave}
                  </h2>
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-sm text-gray-600">
                        <th className="pb-2 font-medium">Item</th>
                        <th className="pb-2 font-medium w-40">Assigned To</th>
                        <th className="pb-2 font-medium w-32">Due Date</th>
                        <th className="pb-2 font-medium w-24 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {items.map((item, index) => (
                        <tr key={index} className="border-t border-gray-100">
                          <td className="py-3 pr-4">{item.description}</td>
                          <td className="py-3 text-gray-600">
                            {item.assigned_contact_name || '—'}
                          </td>
                          <td className="py-3 text-gray-600">
                            {item.due_date ? formatDate(item.due_date) : '—'}
                          </td>
                          <td className="py-3 text-center">
                            <span className={`inline-block w-4 h-4 rounded border-2 ${
                              item.status === 'Partial' ? 'bg-amber-200 border-amber-400' : 'border-gray-300'
                            }`} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 pt-4 border-t border-gray-200 text-sm text-gray-500">
          <p>Please provide the requested items at your earliest convenience.</p>
          <p className="mt-1">For questions, contact your project lead.</p>
        </div>
      </div>
    </div>
  );
}
