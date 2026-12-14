export const LEVELS = [
  { level: 1, title: 'Curious Learner', minPoints: 0, badge: '🌱', color: '#64748b' },
  { level: 2, title: 'Knowledge Seeker', minPoints: 50, badge: '📘', color: '#0284c7' },
  { level: 3, title: 'Quiz Challenger', minPoints: 150, badge: '⚡', color: '#2563eb' },
  { level: 4, title: 'Exam Warrior', minPoints: 300, badge: '🛡️', color: '#7c3aed' },
  { level: 5, title: 'GK Scholar', minPoints: 500, badge: '🎓', color: '#d97706' },
  { level: 6, title: 'Master Strategist', minPoints: 800, badge: '🏅', color: '#ea580c' },
  { level: 7, title: 'Grandmaster Aspirant', minPoints: 1200, badge: '👑', color: '#b45309' },
];

export const DIFFICULTY_POINTS = {
  Simple: 10,
  Easy: 10,
  Medium: 15,
  Hard: 25,
  'Very Difficult': 35,
};

export const DIFFICULTY_LEVELS = ['Simple', 'Medium', 'Hard', 'Very Difficult'];

export const CATEGORY_TREE = {
  Mathematics: ['Arithmetic & Number System', 'Algebra', 'Geometry & Trigonometry', 'Probability & Statistics', 'Quantitative Aptitude', 'Calculus & Logic'],
  Science: ['Physics', 'Chemistry', 'Biology', 'Space & Astronomy', 'Environmental Science'],
  History: ['Ancient India', 'Medieval India', 'Modern India', 'World History', 'Art & Culture'],
  Engineering: ['Computer Science', 'Mechanical Engineering', 'Electrical & Electronics', 'Civil Engineering', 'Software & Systems'],
  'AI & Technology': ['Artificial Intelligence', 'Machine Learning', 'Cybersecurity', 'Cloud & Web', 'Robotics'],
  India: ['Indian Constitution', 'Current Affairs', 'Government Schemes', 'Indian Economy', 'Awards & Sports'],
  Geography: ['Indian Geography', 'World Geography', 'Rivers & Mountains', 'Climate & Ecology'],
  'Politics & Law': ['Indian Polity', 'Constitution', 'Public Administration', 'International Relations', 'Legal Studies'],
  'General Knowledge': ['Static GK', 'English & Reasoning'],
};

export const MAIN_CATEGORIES = Object.keys(CATEGORY_TREE);

export const GEN_DEFAULTS = {
  MAIN_CATEGORY: 'Default (Mixed All Categories)',
  SUB_CATEGORY: 'Default (Mixed Topics)',
  DIFFICULTY: 'Default (Balanced Mix)',
  AGE_GROUP: 'Default (All Ages)',
  EDUCATION_LEVEL: 'Default (All Education Levels)',
};

export const AGE_GROUPS = [
  'All Ages',
  'Kids (8-12)',
  'Teens (13-17)',
  'Young Adults (18-25)',
  'Adults (26-35)',
  '35+ Learners',
];

export const EDUCATION_LEVELS = [
  'All Levels',
  'School',
  'Higher Secondary (10+2)',
  'Graduate',
  'Post Graduate',
  'Doctorate',
  'Engineering',
  'Medical',
  'Science',
  'Competitive Exams',
];

export const SUBJECTS = [
  'All Subjects',
  'Indian Polity',
  'Indian History',
  'Indian Geography',
  'Indian Economy',
  'General Science',
  'Current Affairs',
  'Static GK',
  'Mathematics & Aptitude',
  'English & Reasoning',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Artificial Intelligence',
  'Constitution',
];

export const BADGES = [
  { id: 'first_solve', title: 'First Step', desc: 'Solve your first GK question', icon: '🎯', check: (s) => s.solvedIds.length >= 1 },
  { id: 'streak_3', title: 'Hat-Trick', desc: 'Get 3 correct answers in a row', icon: '🔥', check: (s) => s.bestStreak >= 3 },
  { id: 'streak_5', title: 'Unstoppable', desc: 'Get 5 correct answers in a row', icon: '⚡', check: (s) => s.bestStreak >= 5 },
  { id: 'solved_10', title: 'Dedicated Aspirant', desc: 'Solve 10+ MCQs', icon: '📚', check: (s) => s.solvedIds.length >= 10 },
  { id: 'level_3', title: 'Quiz Challenger', desc: 'Reach Level 3 (150+ pts)', icon: '🚀', check: (s) => s.points >= 150 },
  { id: 'level_5', title: 'GK Scholar', desc: 'Reach Level 5 (500+ pts)', icon: '🎓', check: (s) => s.points >= 500 },
  { id: 'level_7', title: 'Top Grandmaster', desc: 'Reach Level 7 (1,200+ pts)', icon: '👑', check: (s) => s.points >= 1200 },
];

export function getLevelInfo(points) {
  let current = LEVELS[0];
  let next = LEVELS[1] || null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (points >= LEVELS[i].minPoints) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || null;
    }
  }
  const progressPercent = next
    ? Math.min(100, Math.round(((points - current.minPoints) / (next.minPoints - current.minPoints)) * 100))
    : 100;
  const pointsToNext = next ? Math.max(0, next.minPoints - points) : 0;
  return { current, next, progressPercent, pointsToNext };
}

export const INITIAL_QUESTIONS = [
  {
    id: 'q-1',
    subject: 'Indian Polity',
    difficulty: 'Easy',
    exam: 'UPSC / SSC',
    question: 'Which Article of the Indian Constitution is described by Dr. B.R. Ambedkar as the "Heart and Soul of the Constitution"?',
    options: ['Article 19', 'Article 21', 'Article 32', 'Article 44'],
    correctIndex: 2,
    explanation: 'Article 32 guarantees the Right to Constitutional Remedies, empowering citizens to move the Supreme Court directly via writs for the enforcement of Fundamental Rights.',
  },
  {
    id: 'q-2',
    subject: 'Indian Polity',
    difficulty: 'Medium',
    exam: 'UPSC CSE',
    question: 'Which Article empowers the President of India to promulgate Ordinances during the recess of Parliament?',
    options: ['Article 123', 'Article 213', 'Article 143', 'Article 356'],
    correctIndex: 0,
    explanation: 'Article 123 empowers the President to issue Ordinances when either House of Parliament is not in session. Article 213 grants similar powers to State Governors.',
  },
  {
    id: 'q-3',
    subject: 'Indian History',
    difficulty: 'Easy',
    exam: 'SSC CGL / UPSC',
    question: 'Which Indus Valley site is famous for an ancient tidal dockyard connected to the Sabarmati river basin?',
    options: ['Kalibangan', 'Lothal', 'Mohenjo-daro', 'Banawali'],
    correctIndex: 1,
    explanation: 'Lothal in Gujarat was a prominent port city of the Harappan civilization featuring a massive brick-lined tidal dockyard.',
  },
  {
    id: 'q-4',
    subject: 'Indian History',
    difficulty: 'Medium',
    exam: 'UPSC / State PSC',
    question: 'Who founded the "Forward Bloc" inside the Indian National Congress in 1939?',
    options: ['Subhash Chandra Bose', 'Bhagat Singh', 'Jawaharlal Nehru', 'C. Rajagopalachari'],
    correctIndex: 0,
    explanation: 'Netaji Subhash Chandra Bose formed the All India Forward Bloc in 1939 after resigning as Congress President.',
  },
  {
    id: 'q-5',
    subject: 'Indian Geography',
    difficulty: 'Easy',
    exam: 'RRB NTPC / SSC',
    question: 'Majuli, recognized as the world’s largest river island, is located on which river in India?',
    options: ['Ganga', 'Godavari', 'Brahmaputra', 'Narmada'],
    correctIndex: 2,
    explanation: 'Majuli is situated on the Brahmaputra River in Assam and is the cultural hub of Assamese Neo-Vaishnavite heritage.',
  },
  {
    id: 'q-6',
    subject: 'Indian Geography',
    difficulty: 'Medium',
    exam: 'UPSC / SSC',
    question: 'Which tributary joins the Ganga from the right bank as its longest southern tributary?',
    options: ['Yamuna', 'Ghaghara', 'Gomti', 'Gandak'],
    correctIndex: 0,
    explanation: 'The Yamuna originates at Yamunotri Glacier and merges with the Ganga at Prayagraj (Triveni Sangam).',
  },
  {
    id: 'q-7',
    subject: 'Indian Economy',
    difficulty: 'Hard',
    exam: 'UPSC / RBI / IBPS',
    question: 'In India, how many members are in the Monetary Policy Committee (MPC), and who serves as its ex-officio Chairperson?',
    options: [
      '5 members, Union Finance Minister',
      '6 members, Governor of RBI',
      '7 members, Chief Economic Advisor',
      '6 members, Finance Secretary',
    ],
    correctIndex: 1,
    explanation: 'The MPC has 6 members (3 from RBI and 3 nominated by the Central Government), chaired ex-officio by the Governor of RBI.',
  },
  {
    id: 'q-8',
    subject: 'Indian Economy',
    difficulty: 'Medium',
    exam: 'Banking / SSC',
    question: 'Which institution publishes the Wholesale Price Index (WPI) in India?',
    options: [
      'Reserve Bank of India',
      'Office of the Economic Adviser (DPIIT)',
      'NITI Aayog',
      'Securities and Exchange Board of India',
    ],
    correctIndex: 1,
    explanation: 'The Office of the Economic Adviser under the Department for Promotion of Industry and Internal Trade (Ministry of Commerce & Industry) compiles and releases WPI.',
  },
  {
    id: 'q-9',
    subject: 'General Science',
    difficulty: 'Medium',
    exam: 'RRB / SSC / UPSC',
    question: 'Which heavy-lift launch vehicle was human-rated by ISRO for the Gaganyaan crewed mission?',
    options: ['PSLV-C56', 'GSLV Mk II', 'LVM3 (HLVM3)', 'SSLV-D2'],
    correctIndex: 2,
    explanation: 'The Launch Vehicle Mark-3 (LVM3), human-rated as HLVM3, is configured to launch the Gaganyaan crew module into low earth orbit.',
  },
  {
    id: 'q-10',
    subject: 'General Science',
    difficulty: 'Easy',
    exam: 'SSC / Railway',
    question: 'Which vitamin is primarily synthesized in human skin upon exposure to sunlight?',
    options: ['Vitamin A', 'Vitamin C', 'Vitamin D', 'Vitamin K'],
    correctIndex: 2,
    explanation: 'Ultraviolet-B (UVB) rays from sunlight trigger the synthesis of Vitamin D (cholecalciferol) in the skin.',
  },
  {
    id: 'q-11',
    subject: 'Static GK',
    difficulty: 'Easy',
    exam: 'SSC / Teaching',
    question: 'Sattriya classical dance tradition originated in which Indian state?',
    options: ['Manipur', 'Odisha', 'Assam', 'Kerala'],
    correctIndex: 2,
    explanation: 'Sattriya originated in 15th-century Assam under the Vaishnava saint-scholar Srimanta Sankaradeva.',
  },
  {
    id: 'q-12',
    subject: 'Static GK',
    difficulty: 'Medium',
    exam: 'UPSC / State PSC',
    question: 'Which Indian site was designated as India’s first National Marine Park?',
    options: [
      'Gulf of Mannar National Park',
      'Marine National Park, Gulf of Kutch',
      'Mahatma Gandhi Marine National Park',
      'Gahirmatha Marine Sanctuary',
    ],
    correctIndex: 1,
    explanation: 'Established in 1982 in Gujarat, the Marine National Park in the Gulf of Kutch is India’s first national marine park.',
  },
  {
    id: 'q-13',
    subject: 'Current Affairs',
    difficulty: 'Medium',
    exam: 'UPSC / Banking',
    question: 'The joint Earth-observation radar satellite mission NISAR is developed by ISRO in partnership with which space agency?',
    options: ['ESA', 'JAXA', 'NASA', 'Roscosmos'],
    correctIndex: 2,
    explanation: 'NISAR (NASA-ISRO Synthetic Aperture Radar) is a dual-frequency radar satellite developed jointly by NASA and ISRO.',
  },
  {
    id: 'q-14',
    subject: 'Mathematics & Aptitude',
    difficulty: 'Easy',
    exam: 'SSC CGL / RRB',
    question: 'If the price of an article is increased by 25% and then decreased by 20%, what is the net percentage change?',
    options: ['5% increase', '5% decrease', 'No change (0%)', '2.5% increase'],
    correctIndex: 2,
    explanation: 'Net percentage change = +25 - 20 + (25 × -20)/100 = 5 - 5 = 0% (no change).',
  },
  {
    id: 'q-15',
    subject: 'Mathematics & Aptitude',
    difficulty: 'Medium',
    exam: 'SSC / Banking',
    question: 'A can complete a work in 12 days and B in 18 days. Working together, in how many days will they finish it?',
    options: ['6.5 days', '7.2 days', '8 days', '9 days'],
    correctIndex: 1,
    explanation: 'Total work = LCM(12, 18) = 36 units. Combined efficiency = 3 + 2 = 5 units/day. Time = 36 / 5 = 7.2 days.',
  },
  {
    id: 'q-16',
    subject: 'English & Reasoning',
    difficulty: 'Easy',
    exam: 'SSC / CTET',
    question: 'Identify the figure of speech in: "The wind whispered secrets through the tall pines."',
    options: ['Simile', 'Metaphor', 'Personification', 'Oxymoron'],
    correctIndex: 2,
    explanation: 'Personification attributes human actions (whispering) to non-human entities (the wind).',
  },
  {
    id: 'q-17',
    subject: 'Indian Polity',
    difficulty: 'Hard',
    exam: 'UPSC / CLAT / OJS',
    question: 'In which landmark judgment did the Supreme Court of India propound the "Basic Structure Doctrine"?',
    options: [
      'Golaknath v. State of Punjab',
      'Kesavananda Bharati v. State of Kerala',
      'Maneka Gandhi v. Union of India',
      'Minerva Mills v. Union of India',
    ],
    correctIndex: 1,
    explanation: 'In Kesavananda Bharati (1973), a 13-judge Constitution Bench ruled that Parliament cannot alter the Basic Structure of the Constitution.',
  },
  {
    id: 'q-18',
    subject: 'Indian Economy',
    difficulty: 'Hard',
    exam: 'UPSC / State PSC',
    question: 'Which Parliamentary Committee in India consists exclusively of members from the Lok Sabha?',
    options: [
      'Public Accounts Committee',
      'Estimates Committee',
      'Committee on Public Undertakings',
      'Business Advisory Committee',
    ],
    correctIndex: 1,
    explanation: 'The Estimates Committee has 30 members, all elected exclusively from the Lok Sabha.',
  },
];
