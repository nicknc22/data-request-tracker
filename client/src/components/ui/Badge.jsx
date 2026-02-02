const STATUS_STYLES = {
  'Not Requested': 'bg-gray-100 text-gray-700',
  'Requested': 'bg-blue-100 text-blue-700',
  'Partial': 'bg-amber-100 text-amber-700',
  'Received': 'bg-green-100 text-green-700',
  'N/A': 'bg-gray-50 text-gray-400',
};

const CATEGORY_STYLES = {
  'IT': 'bg-purple-100 text-purple-700',
  'Telecom': 'bg-blue-100 text-blue-700',
  'PBM': 'bg-green-100 text-green-700',
  'Other': 'bg-gray-100 text-gray-700',
};

export function StatusBadge({ status }) {
  return (
    <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${STATUS_STYLES[status] || 'bg-gray-100 text-gray-700'}`}>
      {status}
    </span>
  );
}

export function CategoryBadge({ category }) {
  return (
    <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${CATEGORY_STYLES[category] || 'bg-gray-100 text-gray-700'}`}>
      {category}
    </span>
  );
}
