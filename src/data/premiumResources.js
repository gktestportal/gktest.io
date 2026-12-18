import { CATEGORY_TREE } from './questions';

export const LEGACY_SUBJECT_ALIASES = {
  'Odisha Special GK': 'State Special GK',
};

export function normalizeSubjectName(name = '') {
  return LEGACY_SUBJECT_ALIASES[name] || name;
}

export const CORE_SUBJECT_DESCRIPTIONS = {
  'Current Affairs': 'Daily & monthly national, international, appointments, awards and government schemes.',
  'Languages & Literature': 'English, Hindi, Odia, Sanskrit, World Literature and complete grammar.',
  'Mathematics & Reasoning': 'Arithmetic, Algebra, Geometry, Statistics and foundational logical reasoning.',
  'Science & Technology': 'Physics, Chemistry, Biology, Artificial Intelligence, Space Science and Computer Science.',
  'History & Heritage': 'Ancient, Medieval, Modern Indian History, World History, Archaeology and Culture.',
  'Geography & Environment': 'Physical, Indian & World Geography, Ecology, Climate Change and Biodiversity.',
  'Indian Studies & Politics': 'Indian Constitution, Polity, Governance, Law, Indian Economy and Society.',
  'Economics & Finance': 'Microeconomics, Macroeconomics, Banking, Union Budget, Taxation and Financial Awareness.',
  'Engineering & Applied Science': 'Civil, Mechanical, Electrical, Electronics, Architecture and Applied Technology.',
  'Sports & Awards': 'National & International Sports, Trophies, Championships, Awards and Personalities.',
  'International Studies': 'International Relations, Global Organisations, UN, Diplomacy and Global Affairs.',
  'General Knowledge': 'Static GK, Important Facts, Books & Authors, Famous Places and Miscellaneous.',
};

const CORE_SUBJECT_ICONS = {
  'Current Affairs': '📰',
  'Languages & Literature': '📖',
  'Mathematics & Reasoning': '📐',
  'Science & Technology': '🔬',
  'History & Heritage': '🏛️',
  'Geography & Environment': '🌍',
  'Indian Studies & Politics': '🇮🇳',
  'Economics & Finance': '💰',
  'Engineering & Applied Science': '⚙️',
  'Sports & Awards': '🏆',
  'International Studies': '🌐',
  'General Knowledge': '📚',
};

export const PREMIUM_SUBJECT_CATEGORIES = [
  {
    id: 'reasoning-mental-ability',
    name: 'Reasoning & Mental Ability',
    icon: '🧠',
    categoryGroup: 'Specialised & Aptitude',
    accessLevel: 'premium',
    status: 'published',
    description: 'Logical reasoning, analytical ability, puzzles, verbal and non-verbal reasoning.',
    topics: ['Logical Reasoning', 'Analytical Puzzles', 'Syllogism & Venn Diagrams', 'Non-Verbal & Spatial', 'Data Sufficiency'],
  },
  {
    id: 'banking-insurance',
    name: 'Banking & Insurance Awareness',
    icon: '🏦',
    categoryGroup: 'Specialised & Aptitude',
    accessLevel: 'premium',
    status: 'published',
    description: 'RBI, banking systems, financial institutions, insurance and banking terminology.',
    topics: ['RBI Monetary Policy', 'Commercial & Digital Banking', 'Financial Institutions (NABARD/SEBI)', 'Insurance Principles (IRDAI)', 'Banking Terminology & NPAs'],
  },
  {
    id: 'teaching-aptitude',
    name: 'Teaching Aptitude & Pedagogy',
    icon: '👩‍🏫',
    categoryGroup: 'Specialised & Aptitude',
    accessLevel: 'premium',
    status: 'published',
    description: 'Child development, learning theories, teaching methods and educational psychology.',
    topics: ['Child Development & Growth', 'Learning Theories (Piaget/Vygotsky)', 'Inclusive Education & NEP 2020', 'Classroom Pedagogy & Assessment', 'Educational Psychology'],
  },
  {
    id: 'state-special-gk',
    name: 'State Special GK',
    icon: '🗺️',
    categoryGroup: 'State & Regional GK',
    accessLevel: 'premium',
    status: 'published',
    description: 'State-wise history, geography, culture, economy, festivals, important personalities, government schemes and regional current affairs.',
    topics: [
      'Odisha (History, Culture & Schemes)',
      'Uttar Pradesh, Bihar & Central States',
      'Maharashtra, Gujarat & Rajasthan',
      'Southern States (TN, Karnataka, Kerala, AP/Telangana)',
      'East & North-East States',
      'Union Territories (Delhi, J&K, Ladakh, Puducherry)',
      'State Festivals, Personalities & Current Affairs',
    ],
  },
  {
    id: 'upsc-advanced-gs',
    name: 'UPSC Advanced General Studies',
    icon: '⚖️',
    categoryGroup: 'UPSC & Civil Services',
    accessLevel: 'premium',
    status: 'published',
    description: 'Advanced General Studies, analytical MCQs, case studies and answer-writing practice.',
    topics: ['Constitutional & Judicial Case Studies', 'Macroeconomic Policy & Fiscal Reforms', 'Environment, Ethics & Governance', 'Science, Defence & Geopolitics', 'Mains Answer-Writing Frameworks'],
  },
  {
    id: 'advanced-mocks-pyq',
    name: 'Advanced Mock Tests & Previous Year Papers',
    icon: '⏱️',
    categoryGroup: 'Exams & Practice Series',
    accessLevel: 'premium',
    status: 'published',
    description: 'Full-length tests, timed practice, exam-level questions and detailed solutions.',
    topics: ['UPSC Prelims Full-Length Mocks', 'SSC CGL Tier-I & II Sprints', 'State PSC & OAS Previous Year Papers', 'IBPS PO / SBI Clerk Sectional Tests', 'RRB NTPC CBT Speed Sets'],
  },
  {
    id: 'interview-personality',
    name: 'Interview & Personality Development',
    icon: '🎙️',
    categoryGroup: 'Personality & Interview',
    accessLevel: 'premium',
    status: 'published',
    description: 'Interview preparation, communication skills, group discussions and personality development.',
    topics: ['UPSC / State PSC DAF Interview Strategy', 'Ethical Dilemma & Situation Reaction', 'Group Discussion & Communication', 'Current Affairs Opinion Framing', 'Body Language & Confidence'],
  },
];

export const DEFAULT_UNIFIED_SUBJECTS = [
  ...Object.keys(CATEGORY_TREE).map((cat, idx) => ({
    id: `core-${cat.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`,
    name: cat,
    icon: CORE_SUBJECT_ICONS[cat] || '📘',
    categoryGroup: 'Core GK & Academic',
    description: CORE_SUBJECT_DESCRIPTIONS[cat] || `Complete study notes and exam MCQs for ${cat}.`,
    accessLevel: 'free',
    status: 'published',
    sortOrder: idx + 1,
    topics: (CATEGORY_TREE[cat] || []).map((t) => ({ name: t, accessLevel: 'free' })),
  })),
  ...PREMIUM_SUBJECT_CATEGORIES.map((p, idx) => ({
    id: p.id,
    name: p.name,
    icon: p.icon,
    categoryGroup: p.categoryGroup,
    description: p.description,
    accessLevel: p.accessLevel || 'premium',
    status: p.status || 'published',
    sortOrder: 100 + idx + 1,
    topics: (p.topics || []).map((t) =>
      typeof t === 'string' ? { name: t, accessLevel: p.accessLevel || 'premium' } : t
    ),
  })),
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const INDIAN_UNION_TERRITORIES = [
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi (NCT)',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

export const INDIAN_STATES_AND_UTS = [
  'All States & UTs',
  ...INDIAN_STATES,
  ...INDIAN_UNION_TERRITORIES,
];

export const STATE_REGIONS = ['All (36)', 'North', 'East & NE', 'West & Central', 'South', 'Union Territory'];

export const INDIAN_STATE_METADATA = {
  'Andhra Pradesh': { type: 'State', region: 'South', capital: 'Amaravati' },
  'Arunachal Pradesh': { type: 'State', region: 'East & NE', capital: 'Itanagar' },
  Assam: { type: 'State', region: 'East & NE', capital: 'Dispur' },
  Bihar: { type: 'State', region: 'East & NE', capital: 'Patna' },
  Chhattisgarh: { type: 'State', region: 'West & Central', capital: 'Raipur' },
  Goa: { type: 'State', region: 'West & Central', capital: 'Panaji' },
  Gujarat: { type: 'State', region: 'West & Central', capital: 'Gandhinagar' },
  Haryana: { type: 'State', region: 'North', capital: 'Chandigarh' },
  'Himachal Pradesh': { type: 'State', region: 'North', capital: 'Shimla' },
  Jharkhand: { type: 'State', region: 'East & NE', capital: 'Ranchi' },
  Karnataka: { type: 'State', region: 'South', capital: 'Bengaluru' },
  Kerala: { type: 'State', region: 'South', capital: 'Thiruvananthapuram' },
  'Madhya Pradesh': { type: 'State', region: 'West & Central', capital: 'Bhopal' },
  Maharashtra: { type: 'State', region: 'West & Central', capital: 'Mumbai' },
  Manipur: { type: 'State', region: 'East & NE', capital: 'Imphal' },
  Meghalaya: { type: 'State', region: 'East & NE', capital: 'Shillong' },
  Mizoram: { type: 'State', region: 'East & NE', capital: 'Aizawl' },
  Nagaland: { type: 'State', region: 'East & NE', capital: 'Kohima' },
  Odisha: { type: 'State', region: 'East & NE', capital: 'Bhubaneswar' },
  Punjab: { type: 'State', region: 'North', capital: 'Chandigarh' },
  Rajasthan: { type: 'State', region: 'West & Central', capital: 'Jaipur' },
  Sikkim: { type: 'State', region: 'East & NE', capital: 'Gangtok' },
  'Tamil Nadu': { type: 'State', region: 'South', capital: 'Chennai' },
  Telangana: { type: 'State', region: 'South', capital: 'Hyderabad' },
  Tripura: { type: 'State', region: 'East & NE', capital: 'Agartala' },
  'Uttar Pradesh': { type: 'State', region: 'North', capital: 'Lucknow' },
  Uttarakhand: { type: 'State', region: 'North', capital: 'Dehradun' },
  'West Bengal': { type: 'State', region: 'East & NE', capital: 'Kolkata' },
  'Andaman and Nicobar Islands': { type: 'UT', region: 'Union Territory', capital: 'Sri Vijaya Puram (Port Blair)' },
  Chandigarh: { type: 'UT', region: 'Union Territory', capital: 'Chandigarh' },
  'Dadra and Nagar Haveli and Daman and Diu': { type: 'UT', region: 'Union Territory', capital: 'Daman' },
  'Delhi (NCT)': { type: 'UT', region: 'Union Territory', capital: 'New Delhi' },
  'Jammu and Kashmir': { type: 'UT', region: 'Union Territory', capital: 'Srinagar / Jammu' },
  Ladakh: { type: 'UT', region: 'Union Territory', capital: 'Leh' },
  Lakshadweep: { type: 'UT', region: 'Union Territory', capital: 'Kavaratti' },
  Puducherry: { type: 'UT', region: 'Union Territory', capital: 'Puducherry' },
};

export const INDIAN_EXAMS = [
  { id: 'all', label: 'All Indian Exams', shortName: 'All Exams', badge: 'Combined', focus: 'Complete Competitive Question Bank', accent: '#0f2744', keywords: [] },
  { id: 'upsc', label: 'UPSC Civil Services (IAS / IPS)', shortName: 'UPSC CSE', badge: 'Civil Services', focus: 'Polity, History, Economy, Environment & CSAT', accent: '#2563eb', keywords: ['upsc', 'ias', 'csat', 'prelims'] },
  { id: 'ssc', label: 'SSC (CGL / CHSL / CPO / MTS)', shortName: 'SSC CGL / CHSL', badge: 'Central Govt', focus: 'Static GK, General Science, Reasoning & Polity', accent: '#059669', keywords: ['ssc', 'cgl', 'chsl', 'cpo'] },
  { id: 'rrb', label: 'Railway (RRB NTPC / Group D / JE)', shortName: 'Railway RRB', badge: 'Railways', focus: 'General Science, Indian Geography, History & CA', accent: '#d97706', keywords: ['rrb', 'railway', 'ntpc'] },
  { id: 'banking', label: 'Banking & Insurance (IBPS / SBI / RBI)', shortName: 'Banking & RBI', badge: 'Finance & RBI', focus: 'RBI Policy, Banking Awareness, Economy & Budget', accent: '#7c3aed', keywords: ['ibps', 'sbi', 'rbi', 'banking', 'lic', 'niacl'] },
  { id: 'state-psc', label: 'State PSC (OPSC / UPPSC / BPSC / RAS)', shortName: 'State PSC', badge: 'State Services', focus: 'State Special GK, Constitution, Governance & History', accent: '#0284c7', keywords: ['psc', 'opsc', 'ras', 'mpsc', 'jkpsc', 'uppsc', 'bpsc', 'osssc', 'ossc'] },
  { id: 'teaching', label: 'Teaching (CTET / OTET / KVS / NET)', shortName: 'Teaching & TET', badge: 'Education', focus: 'Pedagogy, Learning Theories, Languages & GK', accent: '#db2777', keywords: ['ctet', 'otet', 'tet', 'kvs', 'dsssb', 'teaching', 'tgt', 'pgt', 'net'] },
  { id: 'defence', label: 'Defence (NDA / CDS / AFCAT)', shortName: 'Defence Forces', badge: 'Armed Forces', focus: 'Defence Studies, Geography, History & Science', accent: '#dc2626', keywords: ['defence', 'nda', 'cds', 'afcat', 'agniveer'] },
  { id: 'engineering', label: 'Engineering & PSU (GATE / ESE / JE)', shortName: 'Engineering & JE', badge: 'Technical & PSU', focus: 'Applied Physics, Electronics, Civil & Mechanics', accent: '#0d9488', keywords: ['gate', 'ese', 'je', 'engineering'] },
  { id: 'law', label: 'Law & Judiciary (CLAT / AILET / OJS)', shortName: 'Law & Judiciary', badge: 'Legal Studies', focus: 'Constitutional Law, Legal Reasoning & Polity', accent: '#4f46e5', keywords: ['clat', 'ailet', 'ojs', 'law'] },
];

export function matchQuestionState(q, stateName) {
  if (!stateName || stateName === 'All States & UTs') return Boolean(q.stateTag || q.mainCategory === 'State Special GK');
  const norm = stateName.toLowerCase();
  const baseName = norm.replace(/\s*\([^)]*\)\s*/g, '').trim();
  const tokens = baseName === 'dadra and nagar haveli and daman and diu'
    ? ['dadra', 'daman', 'diu']
    : baseName === 'andaman and nicobar islands'
    ? ['andaman', 'nicobar']
    : baseName === 'jammu and kashmir'
    ? ['jammu', 'kashmir', 'jkpsc']
    : [baseName];
  if (q.stateTag && q.stateTag.toLowerCase() === norm) return true;
  const hay = `${q.stateTag || ''} ${q.subject || ''} ${q.subCategory || ''} ${q.question || ''} ${q.explanation || ''}`.toLowerCase();
  return tokens.some((t) => hay.includes(t));
}

export function matchQuestionExam(q, examLabel) {
  if (!examLabel || examLabel === 'All Indian Exams') return true;
  if (q.exam && q.exam.toLowerCase() === examLabel.toLowerCase()) return true;
  const cfg = INDIAN_EXAMS.find((e) => e.label === examLabel || e.id === examLabel);
  const kws = cfg ? cfg.keywords : [examLabel.toLowerCase()];
  if (kws.length === 0) return true;
  const hay = `${q.exam || ''} ${q.mainCategory || ''} ${q.subCategory || ''} ${q.question || ''}`.toLowerCase();
  return kws.some((kw) => hay.includes(kw));
}

export function filterQuestionsByTrack({
  questions = [],
  trackMode = 'subject', // 'subject' | 'state' | 'exam'
  subject = 'All Subjects',
  subSubject = 'All Sub-Subjects',
  stateName = 'All States & UTs',
  examName = 'All Indian Exams',
  difficulty = 'All',
  search = '',
}) {
  return questions.filter((q) => {
    if (trackMode === 'subject') {
      if (subject !== 'All Subjects' && subject !== 'All Categories' && q.mainCategory !== subject && q.subject !== subject) {
        return false;
      }
      if (
        subSubject !== 'All Sub-Subjects' &&
        subSubject !== 'All Sub-Categories' &&
        subSubject !== 'All Topics' &&
        q.subCategory !== subSubject &&
        q.subject !== subSubject &&
        !(Array.isArray(q.topics) && q.topics.includes(subSubject))
      ) {
        return false;
      }
    } else if (trackMode === 'state') {
      if (!matchQuestionState(q, stateName)) return false;
    } else if (trackMode === 'exam') {
      if (!matchQuestionExam(q, examName)) return false;
    }

    if (difficulty && difficulty !== 'All') {
      const d = q.difficulty || 'Simple';
      if ((difficulty === 'Simple' || difficulty === 'Easy') && d !== 'Simple' && d !== 'Easy') return false;
      if ((difficulty === 'Medium' || difficulty === 'Moderate') && d !== 'Medium' && d !== 'Moderate') return false;
      if ((difficulty === 'Hard' || difficulty === 'Difficult') && d !== 'Hard' && d !== 'Difficult') return false;
      if ((difficulty === 'Very Difficult' || difficulty === 'Advanced') && d !== 'Very Difficult' && d !== 'Advanced') return false;
    }

    if (search && search.trim()) {
      const s = search.trim().toLowerCase();
      const hay = `${q.question} ${q.mainCategory || ''} ${q.subCategory || ''} ${q.subject || ''} ${q.stateTag || ''} ${q.exam || ''} ${q.explanation || ''}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }

    return true;
  });
}

export const PORTAL_DIFFICULTIES = ['Easy', 'Moderate', 'Difficult', 'Advanced'];

export const INITIAL_PREMIUM_QUESTIONS = [
  {
    id: 'prem-1',
    mainCategory: 'Reasoning & Mental Ability',
    subCategory: 'Logical Reasoning',
    subject: 'Reasoning & Mental Ability',
    difficulty: 'Moderate',
    exam: 'SSC CGL / IBPS PO',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'Statements: All Tigers are Cats. Some Cats are Lions. No Lion is a Deer. Which conclusion(s) definitely follow? I. Some Cats are not Deer. II. Some Tigers are Lions.',
    options: ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither I nor II follows'],
    correctIndex: 0,
    explanation: 'The portion of Cats overlapping with Lions cannot be Deer (since No Lion is a Deer), so "Some Cats are not Deer" definitely follows. Tiger-Lion overlap is uncertain.',
  },
  {
    id: 'prem-2',
    mainCategory: 'Reasoning & Mental Ability',
    subCategory: 'Analytical Puzzles',
    subject: 'Reasoning & Mental Ability',
    difficulty: 'Difficult',
    exam: 'IBPS PO / UPSC CSAT',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'In a circular arrangement facing the centre, P sits second to the right of Q. R sits immediately left of P and opposite S. T is an immediate neighbour of Q but not S. Who sits opposite T?',
    options: ['P', 'U (the sixth member)', 'Q', 'Cannot be determined'],
    correctIndex: 0,
    explanation: 'Mapping Q at seat 1: P sits at 3 (second right of Q), R sits at 2 (left of P). Opposite R(2) is S(5). T sits at seat 6 (neighbour of Q, not S), so opposite seat 6 is seat 3, occupied by P.',
  },
  {
    id: 'prem-3',
    mainCategory: 'Banking & Insurance Awareness',
    subCategory: 'RBI Monetary Policy',
    subject: 'Banking & Insurance Awareness',
    difficulty: 'Moderate',
    exam: 'IBPS PO / SBI PO / RBI Grade B',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'Under the RBI’s Liquidity Adjustment Facility (LAF), what serves as the floor of the policy interest rate corridor in India?',
    options: ['Bank Rate', 'Standing Deposit Facility (SDF) Rate', 'Cash Reserve Ratio (CRR)', 'Marginal Standing Facility (MSF) Rate'],
    correctIndex: 1,
    explanation: 'Introduced in April 2022, the Standing Deposit Facility (SDF) replaced the fixed reverse repo as the floor of the LAF corridor without requiring collateral from RBI, while MSF serves as the ceiling.',
  },
  {
    id: 'prem-4',
    mainCategory: 'Banking & Insurance Awareness',
    subCategory: 'Insurance Principles (IRDAI)',
    subject: 'Banking & Insurance Awareness',
    difficulty: 'Easy',
    exam: 'LIC AAO / NIACL AO',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'Which principle of insurance ensures that the insured cannot make a profit out of a loss and is restored only to the pre-loss financial position?',
    options: ['Principle of Subrogation', 'Principle of Indemnity', 'Principle of Causa Proxima', 'Principle of Uberrimae Fidei'],
    correctIndex: 1,
    explanation: 'The Principle of Indemnity restricts compensation to the actual financial loss suffered (except life/personal accident policies).',
  },
  {
    id: 'prem-5',
    mainCategory: 'Teaching Aptitude & Pedagogy',
    subCategory: 'Learning Theories (Piaget/Vygotsky)',
    subject: 'Teaching Aptitude & Pedagogy',
    difficulty: 'Moderate',
    exam: 'CTET / OTET / UGC NET',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'According to Lev Vygotsky’s sociocultural theory, temporary support provided by a "More Knowledgeable Other" (MKO) to help a learner complete a task just beyond independent capability is called:',
    options: ['Assimilation', 'Scaffolding', 'Equilibration', 'Operant Conditioning'],
    correctIndex: 1,
    explanation: 'Scaffolding refers to tailored instructional support within the Zone of Proximal Development (ZPD), gradually withdrawn as competence grows.',
  },
  {
    id: 'prem-6',
    mainCategory: 'Teaching Aptitude & Pedagogy',
    subCategory: 'Inclusive Education & NEP 2020',
    subject: 'Teaching Aptitude & Pedagogy',
    difficulty: 'Easy',
    exam: 'CTET / KVS / DSSSB',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'What is the new curricular and pedagogical structure proposed by the National Education Policy (NEP) 2020 replacing the 10+2 system?',
    options: ['5 + 3 + 4 + 3', '5 + 3 + 3 + 4', '4 + 4 + 3 + 4', '6 + 3 + 3 + 3'],
    correctIndex: 1,
    explanation: 'NEP 2020 restructures school education into the 5+3+3+4 design: Foundational (5), Preparatory (3), Middle (3), and Secondary (4) stages.',
  },
  {
    id: 'prem-7',
    mainCategory: 'State Special GK',
    subCategory: 'Odisha (History, Culture & Schemes)',
    subject: 'Odisha',
    stateTag: 'Odisha',
    difficulty: 'Moderate',
    exam: 'OPSC OAS / OSSC CGL',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'Which Ganga dynasty ruler began the construction of the iconic Sun Temple at Konark in Odisha in the 13th century CE?',
    options: ['Anantavarman Chodaganga Deva', 'Narasimhadeva I', 'Kapilendra Deva', 'Kharavela'],
    correctIndex: 1,
    explanation: 'King Narasimhadeva I (1238–1264 CE) of the Eastern Ganga dynasty commissioned the Konark Sun Temple (Black Pagoda).',
  },
  {
    id: 'prem-8',
    mainCategory: 'State Special GK',
    subCategory: 'Odisha (History, Culture & Schemes)',
    subject: 'Odisha',
    stateTag: 'Odisha',
    difficulty: 'Moderate',
    exam: 'OPSC OAS / OSSSC RI',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'Which river forms the Duduma Waterfall on the border of Koraput district (Odisha) and Andhra Pradesh?',
    options: ['Baitarani River', 'Rushikulya River', 'Machkund (Sileru) River', 'Subarnarekha River'],
    correctIndex: 2,
    explanation: 'The Machkund River (known downstream as Sileru, a tributary of the Sabari/Godavari basin) creates the 175-metre Duduma Waterfall.',
  },
  {
    id: 'prem-13',
    mainCategory: 'State Special GK',
    subCategory: 'Maharashtra, Gujarat & Rajasthan',
    subject: 'Maharashtra / Rajasthan',
    stateTag: 'Rajasthan',
    difficulty: 'Moderate',
    exam: 'RAS / MPSC / State PSC',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'The UNESCO World Heritage "Hill Forts of Rajasthan" group includes six majestic forts. Which of the following is NOT one of those six UNESCO-listed forts?',
    options: ['Chittorgarh Fort', 'Kumbhalgarh Fort', 'Mehrangarh Fort', 'Amber (Amer) Fort'],
    correctIndex: 2,
    explanation: 'The six UNESCO-listed Hill Forts of Rajasthan are Chittorgarh, Kumbhalgarh, Ranthambore, Gagron, Amber, and Jaisalmer. Mehrangarh Fort (Jodhpur) is not part of that cluster.',
  },
  {
    id: 'prem-14',
    mainCategory: 'State Special GK',
    subCategory: 'Union Territories (Delhi, J&K, Ladakh, Puducherry)',
    subject: 'Union Territories',
    stateTag: 'Ladakh',
    difficulty: 'Easy',
    exam: 'UPSC / JKPSC / SSC',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'Under the Jammu and Kashmir Reorganisation Act, 2019 (effective October 31, 2019), how were Jammu & Kashmir and Ladakh constituted?',
    options: [
      'Both UTs with legislatures',
      'J&K as a UT with a legislature; Ladakh as a UT without a legislature',
      'Ladakh with a legislature; J&K without a legislature',
      'Both remained full states with special status',
    ],
    correctIndex: 1,
    explanation: 'Effective October 31, 2019, Jammu & Kashmir became a Union Territory with a Legislative Assembly, while Ladakh became a Union Territory without a legislature.',
  },
  {
    id: 'prem-9',
    mainCategory: 'UPSC Advanced General Studies',
    subCategory: 'Constitutional & Judicial Case Studies',
    subject: 'UPSC Advanced General Studies',
    difficulty: 'Advanced',
    exam: 'UPSC CSE Prelims',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'Consider the Ninth Schedule of the Indian Constitution: In I.R. Coelho vs State of Tamil Nadu (2007), the Supreme Court held that laws placed in the Ninth Schedule after which date are open to judicial review if they violate the Basic Structure?',
    options: ['January 26, 1950', 'April 24, 1973', 'December 18, 1976', 'June 25, 1975'],
    correctIndex: 1,
    explanation: 'In I.R. Coelho (2007), a 9-judge bench ruled that laws added to the Ninth Schedule on or after April 24, 1973 (the date of the Kesavananda Bharati judgment) are subject to judicial review on the touchstone of the Basic Structure doctrine.',
  },
  {
    id: 'prem-10',
    mainCategory: 'UPSC Advanced General Studies',
    subCategory: 'Macroeconomic Policy & Fiscal Reforms',
    subject: 'UPSC Advanced General Studies',
    difficulty: 'Difficult',
    exam: 'UPSC CSE / RBI Grade B',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'In public finance, which indicator measures the Government of India’s current borrowing requirement excluding interest obligations on past accumulated debt?',
    options: ['Revenue Deficit', 'Effective Revenue Deficit', 'Primary Deficit', 'Monetized Deficit'],
    correctIndex: 2,
    explanation: 'Primary Deficit equals Fiscal Deficit minus Interest Payments, showing how much borrowing goes toward current expenditures rather than servicing past debt.',
  },
  {
    id: 'prem-11',
    mainCategory: 'Advanced Mock Tests & Previous Year Papers',
    subCategory: 'UPSC Prelims Full-Length Mocks',
    subject: 'Advanced Mock Tests & Previous Year Papers',
    difficulty: 'Difficult',
    exam: 'UPSC PYQ / Mock',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'Which Biosphere Reserve in India is home to the world’s largest known nesting congregation (Arribada) of Olive Ridley sea turtles along the Rushikulya and Gahirmatha coasts?',
    options: ['Gulf of Mannar', 'Similipal & Bhitarkanika Coast', 'Sundarbans', 'Great Nicobar'],
    correctIndex: 1,
    explanation: 'Gahirmatha Marine Sanctuary (adjacent to Bhitarkanika National Park) and Rushikulya rookery in Odisha witness mass Arribada nesting of Olive Ridley turtles.',
  },
  {
    id: 'prem-12',
    mainCategory: 'Interview & Personality Development',
    subCategory: 'Ethical Dilemma & Situation Reaction',
    subject: 'Interview & Personality Development',
    difficulty: 'Moderate',
    exam: 'UPSC / State PSC Interview Board',
    accessTier: 'premium',
    approvalStatus: 'approved',
    updatedAt: '2026-12-15',
    question: 'During a Civil Services Personality Test, an interviewer strongly challenges your policy stance with a counter-factual statistic. What demonstrates the ideal administrative temperament?',
    options: [
      'Immediately abandon your view to agree with the panel member',
      'Acknowledge valid nuance, examine the statistic calmly, and present a balanced, evidence-based synthesis',
      'Interrupt firmly and insist your initial textbook source is infallible',
      'Change the topic to an unrelated constitutional article',
    ],
    correctIndex: 1,
    explanation: 'Selection boards evaluate intellectual honesty, composure under stress, balanced judgment, and openness to valid counter-arguments without spinelessness or rigidity.',
  },
];

export const INITIAL_STUDY_MATERIALS = [
  {
    id: 'mat-free-1',
    title: 'Indian Constitution: Fundamental Rights & Writs Quick Revision',
    subject: 'Indian Studies & Politics',
    topic: 'Indian Constitution',
    accessTier: 'free',
    materialType: 'notes',
    content: 'Articles 12–35 cover Fundamental Rights. Article 32 empowers the Supreme Court (5 writs: Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo Warranto) while Article 226 empowers High Courts.',
  },
  {
    id: 'mat-free-2',
    title: 'Daily Current Affairs Digest: National Schemes & Summits',
    subject: 'Current Affairs',
    topic: 'Government Schemes',
    accessTier: 'free',
    materialType: 'briefing',
    content: 'Key high-yield points on PM-KUSUM, Digital Public Infrastructure (UPI/ONDC), and major bilateral defence exercises regularly tested in SSC, Banking, and State PSC exams.',
  },
  {
    id: 'mat-prem-1',
    title: 'State Special GK Compendium: Odisha, Major States & Union Territories',
    subject: 'State Special GK',
    topic: 'Odisha (History, Culture & Schemes)',
    stateTag: 'All States & UTs (incl. Odisha)',
    accessTier: 'premium',
    materialType: 'exclusive-pdf-notes',
    content: 'State-wise revision capsule covering Odisha (Kalinga War, Kharavela, Eastern Ganga dynasty, Mahanadi-Brahmani-Baitarani, Chilika, state welfare schemes), major Indian states (history, rivers, folk dances, minerals,GI tags), and Union Territories governance.',
  },
  {
    id: 'mat-prem-2',
    title: 'UPSC GS Answer-Writing & Case Study Blueprint (150/250 Words)',
    subject: 'UPSC Advanced General Studies',
    topic: 'Mains Answer-Writing Frameworks',
    accessTier: 'premium',
    materialType: 'case-study',
    content: 'PESTLE & Constitutional-Value framework: Intro (context/data) -> Multi-dimensional Body (Governance, Economy, Environment, Ethical angle with Articles & Committees) -> Forward-looking Way Forward.',
  },
  {
    id: 'mat-prem-3',
    title: 'UPSC / State PSC / Banking Interview & DAF Master Guide',
    subject: 'Interview & Personality Development',
    topic: 'UPSC / State PSC DAF Interview Strategy',
    accessTier: 'premium',
    materialType: 'interview-guide',
    content: 'How to defend hometown, graduation subject, hobbies, and current policy debates. Includes 15 model Situation Reaction answers for administrative integrity, disaster management, and stakeholder conflicts.',
  },
];

export const INITIAL_MOCK_TESTS = [
  {
    id: 'mock-subject-all',
    title: 'All-19 Subjects Master Mock (15 MCQs)',
    subject: 'All Subjects',
    mockType: 'Subject Wise',
    accessTier: 'open',
    durationMinutes: 15,
    isPyq: false,
    yearLabel: 'Subject Wise',
    questionIds: ['q-1', 'q-2', 'q-3', 'q-4', 'q-5', 'q-6', 'q-7', 'q-8', 'q-9', 'q-10', 'prem-1', 'prem-3', 'prem-5', 'ex-eng-1', 'ex-law-1'],
  },
  {
    id: 'mock-state-all',
    title: 'All-India 28 States & 8 UTs Special Mock',
    subject: 'State Special GK',
    mockType: 'State Wise',
    accessTier: 'open',
    durationMinutes: 15,
    isPyq: false,
    yearLabel: 'State Wise',
    questionIds: ['prem-7', 'prem-8', 'prem-13', 'st-ap-1', 'st-as-1', 'st-br-1', 'st-gj-1', 'st-ka-1', 'st-kl-1', 'st-mh-1', 'st-tn-1', 'st-up-1', 'ut-an-1', 'ut-dl-1', 'ut-la-1'],
  },
  {
    id: 'mock-exam-india',
    title: 'All-India Exams Mock (UPSC / SSC / RRB / Banking / Defence)',
    subject: 'Indian Competitive Exams',
    mockType: 'Exam Wise',
    accessTier: 'open',
    durationMinutes: 15,
    isPyq: true,
    yearLabel: 'Exam Wise',
    questionIds: ['prem-9', 'prem-10', 'prem-11', 'prem-12', 'prem-2', 'prem-4', 'prem-6', 'ex-def-1', 'ex-def-2', 'ex-eng-1', 'ex-law-1', 'q-11', 'q-12', 'q-13'],
  },
];
