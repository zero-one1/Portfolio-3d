export type ViewId = 'hero' | 'about' | 'skills' | 'projects' | 'contact';

export type PortfolioSectionId = Exclude<ViewId, 'hero'>;

export type TransitionStyle = 'lamp-bloom' | 'iris' | 'curtain' | 'shutter' | 'blade' | 'horizon';

export interface SectionTheme {
  id: PortfolioSectionId;
  label: string;
  index: string;
  chapterTitle: string;
  accentHex: string;
  accentSoft: string;
  accentText: string;
  transitionStyle: TransitionStyle;
  transitionLabel: string;
}

export const PORTFOLIO_SECTION_ORDER: PortfolioSectionId[] = [
  'about',
  'skills',
  'projects',
  'contact',
];

export const SECTION_THEMES: Record<PortfolioSectionId, SectionTheme> = {
  about: {
    id: 'about',
    label: 'About',
    index: '01',
    chapterTitle: 'About & Engineering Focus',
    accentHex: '#D97706',
    accentSoft: 'rgba(217, 119, 6, 0.12)',
    accentText: '#B45309',
    transitionStyle: 'iris',
    transitionLabel: 'Warm Filament Amber · 3D Aperture Reveal',
  },
  skills: {
    id: 'skills',
    label: 'Skills',
    index: '02',
    chapterTitle: 'Technical Stack & 3D Lab',
    accentHex: '#059669',
    accentSoft: 'rgba(5, 150, 105, 0.12)',
    accentText: '#047857',
    transitionStyle: 'shutter',
    transitionLabel: 'Emerald Matrix · 3D Louver Flip',
  },
  projects: {
    id: 'projects',
    label: 'Projects',
    index: '03',
    chapterTitle: 'Selected Builds & Case Studies',
    accentHex: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.12)',
    accentText: '#6D28D9',
    transitionStyle: 'blade',
    transitionLabel: 'Electric Violet · 3D Blade Sweep',
  },
  contact: {
    id: 'contact',
    label: 'Contact',
    index: '04',
    chapterTitle: 'Recruiting & Collaborations',
    accentHex: '#E11D48',
    accentSoft: 'rgba(225, 29, 72, 0.12)',
    accentText: '#BE123C',
    transitionStyle: 'horizon',
    transitionLabel: 'Rose Coral · 3D Horizon Portal',
  },
};

export interface EducationLevelRecord {
  id: 'mca' | 'bca' | '12th' | '10th';
  step: string;
  shortLabel: string;
  level: string;
  degree: string;
  institution: string;
  boardOrUniversity: string;
  period: string;
  status: 'Pursuing' | 'Completed';
  scoreLabel: string;
  scoreValue: string;
  stream: string;
  highlights: string[];
  subjects: string[];
}

export interface StudentProfile {
  name: string;
  headlineRole: string;
  degree: string;
  university: string;
  graduation: string;
  gpa: string;
  honors: string;
  location: string;
  email: string;
  availability: string;
  bio: string[];
  clubs: string[];
  coursework: string[];
  certifications: { title: string; issuer: string; year: string; image: string }[];
}

export const EDUCATION_QUALIFICATIONS: EducationLevelRecord[] = [
  {
    id: 'mca',
    step: '01',
    shortLabel: 'MCA',
    level: 'Postgraduate Degree',
    degree: 'Master of Computer Applications (MCA)',
    institution: 'Pune Institute of Computer & Management Studies',
    boardOrUniversity: 'Savitribai Phule Pune University (SPPU)',
    period: '2024 — 2026',
    status: 'Pursuing',
    scoreLabel: 'Aggregate CGPA',
    scoreValue: '8.94 / 10.0',
    stream: 'Computer Applications · Java Full-Stack & Cloud Systems',
    highlights: [
      'Specializing in enterprise Java, Spring Boot microservices architecture, and interactive 3D web engineering.',
      'Delivered final capstone e-commerce inventory engine and SLA telemetry tools during industry internship.',
      'Active technical contributor in campus coding circles and peer algorithm mentorship.',
    ],
    subjects: [
      'Enterprise Java & Spring Boot',
      'Design & Analysis of Algorithms',
      'Distributed Systems & Cloud',
      'Advanced DBMS & Query Tuning',
      'Web Engineering & REST APIs',
      'Software Project Management',
    ],
  },
  {
    id: 'bca',
    step: '02',
    shortLabel: 'BCA',
    level: 'Undergraduate Degree',
    degree: 'Bachelor of Computer Applications (BCA)',
    institution: 'Department of Computer Science & Applications, Pune',
    boardOrUniversity: 'Savitribai Phule Pune University (SPPU)',
    period: '2021 — 2024',
    status: 'Completed',
    scoreLabel: 'Final CGPA / Grade',
    scoreValue: '8.68 / 10.0 · First Class',
    stream: 'Computer Applications & Software Development',
    highlights: [
      'Built strong programming foundations across Core Java, C/C++, relational databases, and web fundamentals.',
      'Created full-stack campus utilities and led team lab builds during undergraduate software courses.',
      'Graduated with First Class Distinction across core computer science theory and practical lab exams.',
    ],
    subjects: [
      'Core Java & Object-Oriented Design',
      'Data Structures',
      'Database Management Systems (MySQL)',
      'Operating Systems & Linux',
      'Computer Networks',
      'HTML5, CSS3 & JavaScript',
    ],
  },
  {
    id: '12th',
    step: '03',
    shortLabel: '12th',
    level: 'Higher Secondary (HSC)',
    degree: 'Class XII · Higher Secondary Certificate (12th)',
    institution: 'Junior College of Science & Commerce, Maharashtra',
    boardOrUniversity: 'Maharashtra State Board (MSBSHSE)',
    period: '2020 — 2021',
    status: 'Completed',
    scoreLabel: 'Aggregate Percentage',
    scoreValue: '84.60%',
    stream: 'Science & Computer Science Track',
    highlights: [
      'Completed higher secondary education with focus on Mathematics, analytical problem-solving, and Computer Science.',
      'Developed early interest in procedural logic, Boolean algebra, and structured programming exercises.',
    ],
    subjects: ['Computer Science', 'Mathematics & Statistics', 'Physics', 'Chemistry', 'English'],
  },
  {
    id: '10th',
    step: '04',
    shortLabel: '10th',
    level: 'Secondary School (SSC)',
    degree: 'Class X · Secondary School Certificate (10th)',
    institution: 'Secondary High School, Maharashtra',
    boardOrUniversity: 'Maharashtra State Board (MSBSHSE)',
    period: '2018 — 2019',
    status: 'Completed',
    scoreLabel: 'Aggregate Percentage',
    scoreValue: '88.20%',
    stream: 'General Academic Foundation',
    highlights: [
      'Established consistent academic discipline across Mathematics, Science, and technical school projects.',
      'Participated actively in inter-school science exhibitions and foundational IT literacy workshops.',
    ],
    subjects: ['Mathematics', 'Science & Technology', 'Information & Communication Tech', 'Languages'],
  },
];

export const STUDENT_PROFILE: StudentProfile = {
  name: 'Karuna Gawai',
  headlineRole: 'MCA Student · Java Full-Stack & 3D Web Developer',
  degree: 'Master of Computer Applications (MCA)',
  university: 'Savitribai Phule Pune University (SPPU)',
  graduation: 'Class of 2026',
  gpa: '8.94 / 10.0',
  honors: 'First Class with Distinction · MCA & BCA Merit Track',
  location: 'Pune, India · Open to Relocation',
  email: 'gawaikaruna7@gmail.com',
  availability: 'Available for Full-Time Software Developer & Full-Stack Roles',
  bio: [
    'I specialize in Java Full-Stack Development and interactive modern web interfaces—building secure, scalable Spring Boot services backed by MySQL alongside crisp React and Three.js client applications.',
    'Through hands-on IT Operations and software internships, I enjoy bridging reliable backend architecture, REST API design, and thoughtful spatial user experiences.',
  ],
  clubs: [
    'Google Developer Student Club · Backend Track Member',
    'ACM Campus Coding Circle · Weekly DSA Mentor',
    'Department Technical Symposium · Core Web Coordinator',
  ],
  coursework: [
    'Data Structures & Algorithms',
    'Object-Oriented Programming in Java',
    'Database Management Systems (MySQL)',
    'Operating Systems & Computer Networks',
    'Web Technologies & REST Architecture',
    'Software Engineering & Agile Delivery',
  ],
  certifications: [
    {
      title: 'Java Full-Stack & Spring Boot Microservices',
      issuer: 'Enterprise Engineering Program',
      year: '2026',
      image: '/src/assets/images/karuna_cert_java_1795341164117.jpg',
    },
    {
      title: 'Relational Databases & SQL Query Optimization',
      issuer: 'Oracle Academy / MySQL Track',
      year: '2025',
      image: '/src/assets/images/karuna_cert_sql_1795341164354.jpg',
    },
    {
      title: 'IT Operations & Linux Systems Administration',
      issuer: 'Systems Infrastructure Certification',
      year: '2025',
      image: '/src/assets/images/karuna_cert_linux_1795341164629.jpg',
    },
  ],
};

export interface ProjectCaseStudy {
  id: string;
  title: string;
  subtitle: string;
  category: 'Web Applications' | 'Full-Stack & Java' | '3D & Interactive' | 'Systems & APIs';
  year: string;
  client: string;
  role: string;
  outcome: string;
  image: string;
  accentHex: string;
  featuredSpan?: 'wide' | 'standard';
  stack: string[];
  challenge: string;
  architecture: string;
  impact: string;
}

export const PROJECTS: ProjectCaseStudy[] = [
  {
    id: 'axis-of-art',
    title: 'Axis of Art',
    subtitle: 'Art gallery website for viewing and discovering artwork',
    category: 'Web Applications',
    year: '—',
    client: 'Art Gallery Project',
    role: 'Web Developer',
    outcome: 'A digital gallery experience centered on showcasing art',
    image: '/assets/aistudio/dsc_3233-copy.jpg',
    accentHex: '#D97706',
    featuredSpan: 'wide',
    stack: [],
    challenge:
      'Presenting artwork online calls for an inviting gallery experience that keeps attention on the work.',
    architecture:
      'Designed as a digital gallery, with artwork presentation and visitor browsing at its core.',
    impact: 'Creates a dedicated online space for the gallery to showcase its artwork.',
  },
  {
    id: 'mindquest',
    title: 'MindQuest',
    subtitle: 'Application created for school students',
    category: 'Web Applications',
    year: '—',
    client: 'Student Application',
    role: 'Application Developer',
    outcome: 'A student-focused application for school learners',
    image: '/assets/aistudio/Picture1.png',
    accentHex: '#2563EB',
    featuredSpan: 'standard',
    stack: [],
    challenge:
      'School students need a clear application experience designed around their learning context.',
    architecture:
      'Built as an application for school students, with a student-focused user experience.',
    impact: 'Provides school students with a dedicated digital application.',
  },
  {
    id: 'enterprise-website',
    title: 'Enterprise Website',
    subtitle: 'A real website built for an enterprise',
    category: 'Web Applications',
    year: '—',
    client: 'Enterprise Client',
    role: 'Web Developer',
    outcome: 'A real-world business website, not a concept-only mockup',
    image: '/assets/aistudio/ub-enterprises-hero.png',
    accentHex: '#7C3AED',
    featuredSpan: 'wide',
    stack: [],
    challenge:
      'The project called for a real website to represent an enterprise online.',
    architecture: 'Built and delivered as a website for an enterprise client.',
    impact: 'Adds a real client website to the portfolio alongside concept and academic work.',
  },
];

export interface ExperienceItem {
  period: string;
  role: string;
  company: string;
  location: string;
  summary: string;
}

export const EXPERIENCE: ExperienceItem[] = [
  {
    period: '1 Year Experience · 2025 — 2026',
    role: 'IT Operations Intern',
    company: 'UB Enterprises',
    location: 'Pune, India',
    summary:
      'Supported day-to-day IT operations, Linux system & service health monitoring, incident ticket triage, and MySQL database maintenance across internal engineering workflows.',
  },
];

export interface SkillDomain {
  index: string;
  title: string;
  summary: string;
  accentHex: string;
  items: { name: string; context: string }[];
}

export const SKILL_DOMAINS: SkillDomain[] = [
  {
    index: '01',
    title: 'Java & Backend Engineering',
    summary:
      'Production-oriented REST services, authentication pipelines, and clean layered object-oriented design.',
    accentHex: '#D97706',
    items: [
      { name: 'Core Java 17 & OOP', context: 'Collections, Streams, Exception Hygiene' },
      { name: 'Spring Boot & Spring Security', context: 'REST APIs, JWT Auth, Validation' },
      { name: 'Spring Data JPA & Hibernate', context: 'Entity Mapping, Transactions' },
      { name: 'JUnit 5 & Postman', context: 'API Contract & Integration Testing' },
    ],
  },
  {
    index: '02',
    title: 'Frontend & Interactive 3D',
    summary:
      'Responsive dark-mode web applications, smooth motion choreography, and custom Three.js scenes.',
    accentHex: '#059669',
    items: [
      { name: 'React 19 & TypeScript', context: 'Modular Hooks, Strict Typing' },
      { name: 'Three.js & WebGL2', context: 'PBR Lighting, Raycasting, Shaders' },
      { name: 'Tailwind CSS & Motion', context: '3D Perspective UI & Micro-interactions' },
      { name: 'HTML5, CSS3 & Accessibility', context: 'Semantic DOM, Keyboard Focus' },
    ],
  },
  {
    index: '03',
    title: 'Databases & IT Operations',
    summary:
      'Normalized relational modeling, Linux infrastructure fundamentals, and dependable deployment workflows.',
    accentHex: '#2563EB',
    items: [
      { name: 'MySQL & PostgreSQL', context: 'Joins, Indexing, Query Tuning' },
      { name: 'Linux & Shell Scripting', context: 'Process Logs, Service Monitoring' },
      { name: 'Docker & Container Basics', context: 'Reproducible Dev Environments' },
      { name: 'Incident Triage & Monitoring', context: 'SLA Workflows, Root-Cause Logs' },
    ],
  },
  {
    index: '04',
    title: 'CS Fundamentals & Workflow',
    summary:
      'Strong algorithmic reasoning and collaborative engineering habits honed through internships and labs.',
    accentHex: '#7C3AED',
    items: [
      { name: 'Data Structures & Algorithms', context: 'Graphs, Trees, Dynamic Programming' },
      { name: 'Computer Networks & OS', context: 'HTTP, TCP/IP, Concurrency' },
      { name: 'Git, GitHub & Code Review', context: 'Branching, PR Workflows, CI' },
      { name: 'System Design Basics', context: 'Rate Limiting, Caching, REST Patterns' },
    ],
  },
];

export interface ProofMetric {
  value: string;
  label: string;
  detail: string;
}

export const PROOF_METRICS: ProofMetric[] = [
  {
    value: '8.94',
    label: 'Cumulative CGPA',
    detail: 'Out of 10.0 · First Class Distinction',
  },
  {
    value: '1 Year',
    label: 'IT Operations Intern',
    detail: 'UB Enterprises · Systems & Operations',
  },
];
