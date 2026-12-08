// Departments (keys) and the divisions under each, from the staff intranet "Divisions" menu.
const DIVISIONS_BY_DEPT = {
  'Abuja I Division': ['Commercial Banking Group', 'Retail Banking Group', 'SME Group'],
  'Abuja II Division': ['Commercial Banking Group', 'Retail Banking Group', 'SME Group'],
  'Agency Banking & Financial Inclusion': ['Agency Banking & Financial Inclusion'],
  'Company Secretariat/Legal Services': ['Legal Advisory & Documentation'],
  'Corporate Banking Abuja': ['Corporate Banking Group 1', 'Corporate Banking Group 2', 'Corporate Banking Group 3'],
  'Corporate Services': ['Corporate Communications', 'General Services', 'Human Resources'],
  'Customer Experience': ['Total Quality Management & Complaints', 'User Experience & Contact Center'],
  'E-Business': ['Card Business', 'POS/ATM', 'Partnerships & Projects', 'Digital Channels'],
  'FINCON & Strategy': ['Financial Control (FINCON)', 'Strategy'],
  'Information Security': ['Information Security'],
  'International Settlements': ['International Settlements'],
  'Kano-East Division': ['Commercial Banking Group', 'Retail Banking Group', 'SME Group'],
  'Kano-West Division': ['Commercial Banking Group', 'Retail Banking Group', 'SME Group'],
  'Lagos & South Business Directorate': ['Lagos & South Business Directorate'],
  'Lagos Corporate Business Division': ['Commercial Banking Group - Lagos', 'Corporate Banking Group - Lagos'],
  'Lagos Retails & South-South Division': ['Port Harcourt Group', 'Retail Banking Group Lagos Island', 'Retail Banking Group, Lagos Mainland', 'SME Group'],
  "MD's Directorate": ['Business Process Re-Engineering (BPR)', 'Procurement', 'Products Innovation', 'Cost Efficiency Unit'],
  'North-Central Division': ['Retail Banking Group'],
  'North-East Division': ['Retail Banking Group', 'SME Group'],
  'North-West I Division': ['Commercial Banking', 'Retail Banking', 'SME Group'],
  'North-West II Division': ['Retail Banking Group', 'SME Group'],
  'Operations Division': [
    'Branch Coordination Abuja I',
    'Branch Coordination North-West II',
    'Branch Coordination, Abuja II',
    'Branch Coordination, Lagos & SS',
    'Branch Coordination, NorthEast',
    'Branch Coordination, North-West I',
    'Branch Coordination, South-West',
    'Domestic Operations',
    'Operations Support Group'
  ],
  'Private Banking Abuja Division': ['Private Banking'],
  'Private Banking Kano Division': ['Private Banking'],
  'Public Sector Division': ['Public Sector, Abuja'],
  'Risk Management Directorate': ['Compliance', 'Risk Management'],
  "Shari'ah Audit Group": ['Shariah Audit'],
  'South-West Division': ['Commercial Banking Group', 'Retail Banking Group', 'SME Group'],
  'Systems Control Division': ['Internal Audit', 'Internal Control'],
  'Technology': ['IT Application Management', 'IT Governance & Strategy', 'IT Project Management', 'IT Infrastructure and Operations', 'IT Service Management'],
  'Treasury': ['Treasury']
};

const DEPARTMENTS = Object.keys(DIVISIONS_BY_DEPT);

// Staff categories chosen on the "Your details" page (stored as profile.role)
const CATEGORY_LABELS = {
  MD: 'Managing Director',
  ED: 'Executive Director',
  HOD: 'Head of Division',
  HOG: 'Head of Group',
  Other: 'Other'
};

// Categories saved by earlier versions of the app
const LEGACY_CATEGORIES = {
  'HOD (Department)': 'HOD',   // was "Head of Department", now "Head of Division"
  'HOD (Division)': 'HOG',     // was "Head of Division", now "Head of Group"
  Staff: 'Other'
};

const categoryLabel = (value) => CATEGORY_LABELS[value] || value || '';

// The person's free-text role (job title); older profiles stored a name instead
const personLabel = (profile) => (profile && (profile.title || profile.name)) || 'Anonymous';

export { DEPARTMENTS, DIVISIONS_BY_DEPT, CATEGORY_LABELS, LEGACY_CATEGORIES, categoryLabel, personLabel };
