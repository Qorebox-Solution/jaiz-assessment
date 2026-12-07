const DEPARTMENTS = [
  'Corporate Banking',
  'Retail Banking',
  'Digital Banking & Innovation',
  'Information Technology',
  'Risk Management',
  'Internal Audit',
  'Human Resources',
  'Finance & Strategy',
  'Legal & Compliance',
  'Operations',
  'Marketing & Communications',
  'Treasury'
];

const DIVISIONS_BY_DEPT = {
  'Corporate Banking': ['Corporate Finance', 'Trade Finance', 'Relationship Management', 'SME Banking'],
  'Retail Banking': ['Branch Operations', 'Consumer Lending', 'Deposits', 'Cards & Payments'],
  'Digital Banking & Innovation': ['Digital Channels', 'Product Development', 'Innovation Lab', 'Partnerships'],
  'Information Technology': ['Infrastructure', 'Application Development', 'IT Security', 'Data & Analytics'],
  'Risk Management': ['Credit Risk', 'Operational Risk', 'Market Risk', 'Enterprise Risk'],
  'Internal Audit': ['IT Audit', 'Financial Audit', 'Operational Audit', 'Compliance Audit'],
  'Human Resources': ['Talent Acquisition', 'Learning & Development', 'HR Operations', 'Employee Relations'],
  'Finance & Strategy': ['Financial Reporting', 'Budgeting & Planning', 'Strategy', 'Investor Relations'],
  'Legal & Compliance': ['Legal Advisory', 'Regulatory Compliance', 'Shariah Compliance', 'AML/CFT'],
  'Operations': ['Payment Operations', 'Account Services', 'Reconciliation', 'Facility Management'],
  'Marketing & Communications': ['Brand Management', 'Digital Marketing', 'Corporate Communications', 'Customer Insights'],
  'Treasury': ['Asset & Liability Management', 'Investment', 'Liquidity Management', 'FX Operations']
};

export { DEPARTMENTS, DIVISIONS_BY_DEPT };
