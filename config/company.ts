import type {
  CompanySettingsRecord,
  EnquiryCategory,
  EnquiryStage,
  ExecutiveProfile,
  ProcessStep,
} from "@/types";

export const COMPANY_INFO = {
  name: "RAVS TECH",
  primaryTagline: "Engineering Intelligence. Building Tomorrow.",
  secondaryTagline: "Five Minds. One Vision.",
  philosophy: "Innovate. Engineer. Transform.",
  location: "Coimbatore, Tamil Nadu, India",
  publicEmail: "ravs.glob@gmail.com",
  description:
    "RAVS TECH is a multidisciplinary technology initiative focused on artificial intelligence, software engineering, robotics, automation, embedded systems, industrial technology and innovative product development. We transform complex ideas into intelligent, practical engineering solutions through research, collaboration and technical innovation.",
  heroSupportingText:
    "From intelligent software to connected hardware, RAVS TECH transforms ambitious ideas into practical technology through innovation, research and engineering excellence.",
  leadershipSupportingText:
    "Five co-founders. Complementary expertise. One unified commitment to building intelligent technologies and practical engineering solutions.",
} as const;

export const THEME_TOKENS = {
  obsidianBlack: "#05070D",
  midnightNavy: "#0B1220",
  deepGraphite: "#111827",
  electricBlue: "#2563EB",
  neonCyan: "#00E5FF",
  titaniumSilver: "#BFC9D9",
  pureWhite: "#FFFFFF",
} as const;

/**
 * Official Co-Founders & Executive Leadership.
 * NOTE: Personal/internal notification phone numbers are NEVER stored here.
 * They live exclusively in protected server-side environment variables.
 */
export const OFFICIAL_EXECUTIVES: ExecutiveProfile[] = [
  {
    id: "exec-ceo",
    slug: "ramkrishnamoorthy-kr",
    name: "RAMKRISHNAMOORTHY KR",
    initials: "RK",
    roleCode: "CEO",
    designation: "Co-Founder & Chief Executive Officer — CEO",
    department: "Corporate Vision, AI & Commercialization",
    titleApprovalPending: false,
    dashboardAccess: true,
    responsibilities: [
      "Corporate vision and strategy",
      "Artificial intelligence and innovation",
      "Business development",
      "Project architecture",
      "Research and development",
      "Client relationships",
      "Strategic leadership",
      "Strategic decision-making",
      "Project execution",
      "Technology commercialization",
    ],
    visualizationKey: "ceo",
    accentColor: "#00E5FF",
    orbitAngle: 0,
    displayOrder: 1,
    showOnPublicLeadership: true,
    showInSolarSystem: true,
    isActive: true,
  },
  {
    id: "exec-cto",
    slug: "sarvesh-r",
    name: "SARVESH R",
    initials: "SR",
    roleCode: "CTO",
    designation: "Co-Founder & Chief Technology Officer — CTO",
    department: "Technology Architecture & Systems Security",
    titleApprovalPending: false,
    dashboardAccess: true,
    responsibilities: [
      "Technology architecture",
      "Software engineering",
      "Full-stack development",
      "Technical infrastructure",
      "Software integration",
      "Technical research",
      "System scalability",
      "Technical project supervision",
      "Software quality and security",
    ],
    visualizationKey: "cto",
    accentColor: "#2563EB",
    orbitAngle: (Math.PI * 2) / 5,
  },
  {
    id: "exec-csmo",
    slug: "rithik-ar",
    name: "RITHIK AR",
    initials: "RA",
    roleCode: "CSMO",
    designation: "Co-Founder & Chief Strategy & Markets Officer — CSMO",
    department: "Capital Markets & Strategic Growth",
    titleApprovalPending: true,
    dashboardAccess: false,
    responsibilities: [
      "Capital markets",
      "Business strategy",
      "Market intelligence",
      "Financial analysis",
      "Business opportunity assessment",
      "Investment research",
      "Strategic growth planning",
    ],
    visualizationKey: "csmo",
    accentColor: "#38BDF8",
    orbitAngle: ((Math.PI * 2) / 5) * 2,
  },
  {
    id: "exec-cemo",
    slug: "abhinav-h",
    name: "ABHINAV H",
    initials: "AH",
    roleCode: "CEMO",
    designation: "Co-Founder & Chief Engineering & Mobility Officer — CEMO",
    department: "Mechanical Engineering & Mobility Systems",
    titleApprovalPending: true,
    dashboardAccess: false,
    responsibilities: [
      "Mechanical engineering",
      "Transportation technology",
      "Mobility systems",
      "Hardware engineering",
      "Product design",
      "Mechanical prototyping",
      "Physical system integration",
      "Engineering research",
    ],
    visualizationKey: "cemo",
    accentColor: "#60A5FA",
    orbitAngle: ((Math.PI * 2) / 5) * 3,
  },
  {
    id: "exec-cfoo",
    slug: "akarssh-sl",
    name: "AKARSSH SL",
    initials: "AS",
    roleCode: "CFOO",
    designation: "Co-Founder & Chief Finance & Operations Officer — CFOO",
    department: "Financial Planning & Business Operations",
    titleApprovalPending: true,
    dashboardAccess: false,
    responsibilities: [
      "Financial planning",
      "Budget management",
      "Procurement",
      "Logistics",
      "Operational management",
      "Resource allocation",
      "Cost optimization",
      "Internal business operations",
    ],
    visualizationKey: "cfoo",
    accentColor: "#22D3EE",
    orbitAngle: ((Math.PI * 2) / 5) * 4,
  },
];

export const ENGINEERING_PROCESS_STEPS: ProcessStep[] = [
  {
    number: "01",
    title: "Requirement Analysis",
    summary:
      "Structured discovery of functional goals, operational constraints, budget boundaries and success criteria.",
    deliverables: ["Scope Specification", "Feasibility Brief", "Risk Baseline"],
  },
  {
    number: "02",
    title: "Technical Research",
    summary:
      "Evaluation of algorithms, hardware components, communication protocols and sensor topologies.",
    deliverables: ["Architecture Trade Study", "Component Shortlist"],
  },
  {
    number: "03",
    title: "Architecture and Design",
    summary:
      "Detailed software blueprints, database schemas, PCB/wiring layouts and mechanical CAD envelopes.",
    deliverables: ["System Blueprint", "Interface Contracts", "CAD / UI Prototypes"],
  },
  {
    number: "04",
    title: "Component Procurement",
    summary:
      "Sourcing microcontrollers, sensors, actuators, enclosures and compute resources with cost transparency.",
    deliverables: ["Bill of Materials", "Verified Component Inventory"],
  },
  {
    number: "05",
    title: "Software and Hardware Development",
    summary:
      "Parallel engineering of firmware, AI pipelines, backend APIs, user interfaces and physical assemblies.",
    deliverables: ["Firmware & Source Code", "Mechanical Assembly"],
  },
  {
    number: "06",
    title: "Integration",
    summary:
      "Connecting embedded nodes, cloud telemetry, software dashboards and control workflows into one system.",
    deliverables: ["Integrated Prototype", "End-to-End Telemetry Check"],
  },
  {
    number: "07",
    title: "Testing and Validation",
    summary:
      "Bench testing, fault simulation, security verification and performance tuning against requirements.",
    deliverables: ["Validation Report", "Defect Resolution Log"],
  },
  {
    number: "08",
    title: "Final Delivery",
    summary:
      "Structured handover with deployment packaging, operator walkthroughs and technical documentation.",
    deliverables: ["Release Package", "Technical Manual", "Demo Walkthrough"],
  },
  {
    number: "09",
    title: "Support and Improvements",
    summary:
      "Post-delivery monitoring, iterative refinement, firmware updates and roadmap extensions.",
    deliverables: ["Maintenance Plan", "Iteration Backlog"],
  },
];

export const PUBLIC_NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Technologies", href: "/technologies" },
  { label: "Solutions", href: "/solutions" },
  { label: "Projects", href: "/projects" },
  { label: "Innovation Lab", href: "/innovation-lab" },
  { label: "Leadership", href: "/leadership" },
  { label: "Contact", href: "/contact" },
] as const;

export const ENQUIRY_CATEGORIES: EnquiryCategory[] = [
  "Artificial Intelligence",
  "Machine Learning",
  "Robotics",
  "IoT",
  "Industrial Automation",
  "Software Development",
  "Website Development",
  "Academic Project",
  "Mechanical Engineering",
  "Research and Development",
  "Other",
];

export const ENQUIRY_STAGES: EnquiryStage[] = [
  "New",
  "Reviewed",
  "Contacted",
  "Under Discussion",
  "Requirement Analysis",
  "Quotation Sent",
  "Negotiation",
  "Confirmed",
  "In Progress",
  "Testing",
  "Ready for Delivery",
  "Resolved",
  "Completed",
  "Closed",
  "Archived",
];

export const RAVS_CONNECT_OPTIONS = [
  { label: "Start a New Project", intent: "Start a New Project", action: "wizard" as const },
  { label: "Request a Quotation", intent: "Request a Quotation", action: "wizard" as const },
  { label: "General Enquiry", intent: "General Enquiry", action: "quick" as const },
  { label: "Technical Consultation", intent: "Technical Consultation", action: "wizard" as const },
  { label: "Business Collaboration", intent: "Business Collaboration", action: "quick" as const },
  { label: "Existing Client Support", intent: "Existing Client Support", action: "track" as const },
  { label: "Track My Enquiry", intent: "Track My Enquiry", action: "track" as const },
] as const;

export const DEFAULT_COMPANY_SETTINGS: CompanySettingsRecord = {
  companyName: COMPANY_INFO.name,
  primaryTagline: COMPANY_INFO.primaryTagline,
  secondaryTagline: COMPANY_INFO.secondaryTagline,
  philosophy: COMPANY_INFO.philosophy,
  description: COMPANY_INFO.description,
  location: COMPANY_INFO.location,
  publicEmail: COMPANY_INFO.publicEmail,
  executives: OFFICIAL_EXECUTIVES,
  announcements: [
    {
      id: "ann-1",
      title: "RAVS CONNECT Unified Client Portal Active",
      body: "All project enquiries, technical consultations and quotation requests are routed through a single unified RAVS TECH workspace.",
      status: "published",
      createdAt: "2026-01-15T00:00:00.000Z",
    },
  ],
  faqs: [
    {
      id: "faq-1",
      question: "How does RAVS TECH handle new project enquiries?",
      answer:
        "Submit your requirement through RAVS CONNECT or the Project Enquiry Wizard. You receive a unique enquiry reference ID and secure tracking link while our leadership reviews your technical scope.",
      status: "published",
    },
    {
      id: "faq-2",
      question: "Can I email ravs.glob@gmail.com directly?",
      answer:
        "Yes. Direct emails to ravs.glob@gmail.com are welcome as an alternative contact channel. Please note that direct emails do not trigger the automated RAVS CONNECT workflow unless inbox synchronization is separately configured.",
      status: "published",
    },
    {
      id: "faq-3",
      question: "How does RAVS TECH support academic engineering projects?",
      answer:
        "We provide legitimate technical consultation, architecture mentorship, prototype fabrication guidance and documentation coaching to strengthen student engineering skills. We do not participate in dishonest submissions or impersonation.",
      status: "published",
    },
  ],
  updatedAt: "2026-01-15T00:00:00.000Z",
};
