const BASELINE_ITEMS = [
  // Wave 1
  { description: 'Current contract(s)', wave: 1 },
  { description: 'Current pricing schedule', wave: 1 },
  { description: 'Annual spend summary (last 12 months)', wave: 1 },
  { description: 'Vendor contact information', wave: 1 },
  // Wave 2
  { description: 'Last 12 months of invoices', wave: 2 },
  { description: 'Usage/volume data (last 12 months)', wave: 2 },
  { description: 'Service inventory / asset list', wave: 2 },
];

const IT_ADDONS = [
  // Wave 1
  { description: 'Software license counts and types', wave: 1 },
  { description: 'License renewal dates', wave: 1 },
  { description: 'Infrastructure specifications', wave: 1 },
  // Wave 2
  { description: 'Support ticket volume / SLA performance data', wave: 2 },
  { description: 'User count by location', wave: 2 },
];

const TELECOM_ADDONS = [
  // Wave 1
  { description: 'Circuit/line inventory', wave: 1 },
  { description: 'Current carrier contracts by location', wave: 1 },
  // Wave 2
  { description: 'Call volume data (last 12 months)', wave: 2 },
  { description: 'Mobile device inventory', wave: 2 },
  { description: 'International usage data', wave: 2 },
];

const PBM_ADDONS = [
  // Wave 1
  { description: 'Pharmacy claims data (last 12 months)', wave: 1 },
  { description: 'Current formulary', wave: 1 },
  { description: 'Employee census file', wave: 1 },
  { description: 'Plan design documents', wave: 1 },
  // Wave 2
  { description: 'Rebate schedule / rebate reconciliation reports', wave: 2 },
  { description: 'Specialty pharmacy carve-out details', wave: 2 },
  { description: 'Mail order utilization data', wave: 2 },
  { description: 'Clinical program descriptions', wave: 2 },
];

export function getTemplateItems(category) {
  const items = [...BASELINE_ITEMS];

  switch (category) {
    case 'IT':
      items.push(...IT_ADDONS);
      break;
    case 'Telecom':
      items.push(...TELECOM_ADDONS);
      break;
    case 'PBM':
      items.push(...PBM_ADDONS);
      break;
    case 'Other':
      // Only baseline items
      break;
  }

  return items;
}
