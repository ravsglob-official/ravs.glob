import type { PublicProject } from "@/types";

export const PUBLIC_PROJECTS: PublicProject[] = [
  {
    slug: "aura-dx",
    name: "AURA DX",
    tagline: "Autonomous Multi-Agent Decision Intelligence Platform",
    description:
      "A structured multi-agent decision intelligence architecture coordinating specialized research, analysis, critique and synthesis agents with mandatory human approval checkpoints.",
    problemStatement:
      "Complex engineering and strategic decisions require synthesizing fragmented research, evaluating trade-offs and challenging assumptions without relying on unchecked single-prompt outputs.",
    proposedSolution:
      "AURA DX orchestrates dedicated Research, Analysis, Critic and Decision agents over retrieval-augmented knowledge bases, surfacing transparent reasoning trails and pausing for human executive sign-off before action.",
    technologyDomains: [
      "Large language models",
      "Multi-agent systems",
      "Retrieval-augmented generation",
      "Decision intelligence",
      "Research automation",
      "Human approval workflows",
    ],
    technologyStack: ["TypeScript", "Next.js", "Python", "Vector Retrieval", "Structured Tool APIs"],
    architecture: [
      "Query decomposition and task routing coordinator",
      "Isolated Research & Retrieval agent with source citation tracking",
      "Quantitative & Risk Analysis agent with structured rubrics",
      "Adversarial Critic agent challenging assumptions and edge cases",
      "Human-in-the-loop approval gate before decision publication",
    ],
    status: "Under Development",
    publishStatus: "published",
    applicationAreas: [
      "Technical feasibility evaluation",
      "Market & competitive intelligence synthesis",
      "Structured R&D literature review",
      "Executive decision briefings",
    ],
    futureImprovements: [
      "Domain-specific evaluation benchmarks",
      "Audit replay and provenance graph export",
      "Fine-grained role-based approval policies",
    ],
    relatedProjectSlugs: ["smart-document-verification", "stock-trend-analyzer"],
    visualizationType: "multi-agent",
  },
  {
    slug: "factory-guardian-ai",
    name: "FactoryGuardian AI",
    tagline: "Industrial Safety and Intelligent Machine Monitoring",
    description:
      "A conceptual industrial IoT monitoring and anomaly detection platform tracking machine thermal, vibration and electrical signatures with prototype safety interlocking logic.",
    problemStatement:
      "Unmonitored mechanical wear, overheating and electrical spikes on shop-floor equipment lead to unplanned downtime and hazardous operating conditions.",
    proposedSolution:
      "ESP32-based sensor nodes stream simulated/prototype temperature, vibration and current draw telemetry into an anomaly detection dashboard capable of raising tiered alerts and demonstrating interlock cutoffs.",
    technologyDomains: [
      "Industrial IoT",
      "ESP32",
      "Sensor monitoring",
      "Anomaly detection",
      "Safety interlocking prototypes",
    ],
    technologyStack: ["ESP32", "MQTT / REST", "Python Anomaly Models", "Next.js", "Three.js"],
    architecture: [
      "Edge ESP32 telemetry node with thermal, vibration and current sensors",
      "Threshold & statistical anomaly scoring pipeline",
      "Prototype relay-based interlock demonstration circuit",
      "Operator dashboard with real-time alert log and 3D sensor map",
    ],
    status: "Prototype",
    publishStatus: "published",
    applicationAreas: [
      "Workshop equipment health observability",
      "Predictive maintenance research",
      "Machine utilization visibility",
      "Industrial safety prototyping",
    ],
    futureImprovements: [
      "Edge FFT vibration spectrum analysis",
      "Long-term bearing wear trend modeling",
      "Multi-machine fleet health comparison",
    ],
    relatedProjectSlugs: ["digital-twin-systems", "iot-brake-monitoring"],
    visualizationType: "factory-guardian",
    disclaimer:
      "Conceptual industrial monitoring and safety interlocking prototype. Not a certified industrial safety controller or PLC compliance system.",
  },
  {
    slug: "interactive-smart-city",
    name: "Interactive Smart City",
    tagline: "Connected Urban Infrastructure & Interactive 3D Miniature City",
    description:
      "An integrated IoT urban systems demonstrator combining smart streetlights, adaptive traffic signaling, smart parking states and energy monitoring with an interactive 3D digital twin.",
    problemStatement:
      "Urban energy waste, traffic congestion and opaque infrastructure status are difficult to study and demonstrate without synchronized physical and virtual control models.",
    proposedSolution:
      "A modular ESP32-connected miniature city paired with a real-time interactive 3D control centre enabling live toggling of streetlights, traffic cycles, parking bays, building loads and emergency priority corridors.",
    technologyDomains: [
      "IoT",
      "Smart infrastructure",
      "Traffic management",
      "Smart lighting",
      "Interactive urban systems",
    ],
    technologyStack: ["ESP32", "LED / IR Sensors", "WebSockets", "React Three Fiber", "Next.js"],
    architecture: [
      "Zoned streetlight dimming and occupancy-driven lighting nodes",
      "Coordinated intersection traffic signal state machine",
      "Smart parking occupancy sensing and bay availability tracker",
      "Interactive 3D city twin reflecting simulated urban energy load",
    ],
    status: "Prototype",
    publishStatus: "published",
    applicationAreas: [
      "Smart city engineering demonstrations",
      "Urban energy optimization modeling",
      "Traffic and emergency corridor simulation",
      "Academic IoT showcase platforms",
    ],
    futureImprovements: [
      "Solar microgrid generation simulation layer",
      "Adaptive congestion-driven traffic light timing",
      "Environmental air-quality sensor zone integration",
    ],
    relatedProjectSlugs: ["digital-twin-systems", "factory-guardian-ai"],
    visualizationType: "smart-city",
  },
  {
    slug: "smart-domestic-projector",
    name: "Smart Domestic Projector",
    tagline: "Embedded Thermal Monitoring, Active Cooling & Intelligent Device Interface",
    description:
      "A hardware-software enhancement concept pairing a commercially purchased domestic projector base with RAVS-developed thermal sensing, PWM fan-curve control and smart status telemetry.",
    problemStatement:
      "Compact domestic projectors frequently experience thermal throttling, excessive fan noise or inadequate internal temperature visibility during extended home usage.",
    proposedSolution:
      "RAVS TECH engineered an auxiliary embedded thermal monitoring and intelligent cooling module with closed-loop PWM airflow regulation and a companion control interface integrated around a commercially purchased projector unit.",
    technologyDomains: [
      "Embedded systems",
      "Temperature monitoring",
      "Cooling control",
      "Intelligent device interfaces",
    ],
    technologyStack: ["Microcontroller Firmware", "NTC/Digital Thermal Sensors", "PWM Fan Control", "Web UI"],
    architecture: [
      "Commercially purchased optical projector hardware unit (base unit)",
      "RAVS-developed multi-point internal thermal sensor array",
      "RAVS-developed PID/stepped PWM active cooling controller",
      "Smart status interface for temperature curves and acoustic/cooling profiles",
    ],
    status: "Prototype",
    publishStatus: "published",
    applicationAreas: [
      "Smart consumer electronics thermal management",
      "Embedded closed-loop cooling research",
      "Acoustic vs. thermal optimization prototypes",
    ],
    futureImprovements: [
      "Dust-clogging airflow impedance detection",
      "Ambient room temperature compensation",
      "Over-temperature safe shutdown interlock",
    ],
    relatedProjectSlugs: ["iot-brake-monitoring", "factory-guardian-ai"],
    visualizationType: "projector",
    disclaimer:
      "Hardware Attribution Notice: The base optical projector is commercially purchased hardware. RAVS TECH developed the auxiliary thermal monitoring, intelligent cooling control logic and device interface modifications.",
  },
  {
    slug: "iot-brake-monitoring",
    name: "IoT Brake Monitoring and Brake Fade Warning",
    tagline: "Automotive Thermal Sensing & Prototype Brake Fade Warning System",
    description:
      "An embedded automotive research prototype combining non-contact temperature sensing, IoT telemetry and threshold-based brake fade risk alerts visualized on a 3D rotating brake disc.",
    problemStatement:
      "Repeated heavy braking elevates rotor temperatures into brake-fade regimes where friction efficiency degrades before drivers receive timely thermal feedback.",
    proposedSolution:
      "A conceptual sensor and telemetry architecture measuring simulated/bench rotor temperatures, computing thermal rise rates and issuing staged caution and fade-warning alerts.",
    technologyDomains: [
      "Embedded systems",
      "Automotive monitoring",
      "Temperature sensing",
      "IoT",
      "Warning systems",
    ],
    technologyStack: ["ESP32", "IR Thermal Sensor Concepts", "C++", "IoT Telemetry", "Three.js"],
    architecture: [
      "Non-contact thermal sensing probe positioned toward brake rotor zone",
      "Microcontroller thermal ramp-rate and threshold evaluator",
      "Multi-stage driver alert logic (Nominal / Elevated / Fade Risk)",
      "3D rotor thermal distribution model for analysis and visualization",
    ],
    status: "Prototype",
    publishStatus: "published",
    applicationAreas: [
      "Automotive thermal engineering research",
      "Mobility safety concept demonstrations",
      "Heavy-descent thermal warning studies",
    ],
    futureImprovements: [
      "Wheel-speed correlation for convective cooling estimation",
      "Pad-wear sensor fusion",
      "CAN-bus telemetry logging prototype",
    ],
    relatedProjectSlugs: ["smart-domestic-projector", "digital-twin-systems"],
    visualizationType: "brake-monitor",
    disclaimer:
      "Engineering Prototype Notice: This project is an educational and research prototype only. It is NOT a certified automotive safety system and must not be relied upon for road-vehicle safety.",
  },
  {
    slug: "smart-document-verification",
    name: "Smart Document Verification System",
    tagline: "OCR Extraction & Structured Document Authentication Workflows",
    description:
      "A software verification pipeline combining optical character recognition, structured schema validation and multi-stage human review workflows to detect document inconsistencies.",
    problemStatement:
      "Manual verification of submitted certificates, invoices and identity records is slow, error-prone and vulnerable to formatting inconsistencies.",
    proposedSolution:
      "An automated OCR ingestion and rule-verification engine that extracts structured fields, validates checksums and cross-field rules, flags anomalies and routes exceptions for reviewer approval.",
    technologyDomains: [
      "Document processing",
      "Authentication workflows",
      "OCR",
      "Software verification",
    ],
    technologyStack: ["Python", "OCR Pipelines", "TypeScript", "Next.js", "PostgreSQL"],
    architecture: [
      "Document ingestion with strict file-type and size validation",
      "Image preprocessing and OCR structured text extraction",
      "Rule-based layout, checksum and field consistency engine",
      "Audit-logged reviewer decision dashboard",
    ],
    status: "Under Development",
    publishStatus: "published",
    applicationAreas: [
      "Academic and administrative document screening",
      "Vendor onboarding record validation",
      "Structured invoice and form digitization",
    ],
    futureImprovements: [
      "QR/cryptographic signature verification modules",
      "Batch verification queue with confidence scoring",
      "Role-based redaction for sensitive fields",
    ],
    relatedProjectSlugs: ["aura-dx", "voice-controlled-desktop-assistant"],
    visualizationType: "document-verify",
  },
  {
    slug: "voice-controlled-desktop-assistant",
    name: "Voice-Controlled Desktop Assistant",
    tagline: "Natural Language Speech Recognition & Local Desktop Automation",
    description:
      "A Python-based desktop assistant translating spoken commands into structured intents for application control, file operations and workflow automation.",
    problemStatement:
      "Repetitive workstation tasks break developer and operator focus when switching across applications, system settings and routine command sequences.",
    proposedSolution:
      "A modular speech-to-intent desktop engine combining voice capture, NLP command parsing and permission-scoped automation handlers in Python.",
    technologyDomains: [
      "Speech recognition",
      "Desktop automation",
      "Natural language processing",
      "Python",
    ],
    technologyStack: ["Python", "Speech Recognition", "NLP Intent Parser", "OS Automation APIs"],
    architecture: [
      "Push-to-talk / wake-word audio capture pipeline",
      "Speech-to-text transcription and intent classification",
      "Allowlisted command dispatcher for safe local execution",
      "Audible and visual confirmation feedback layer",
    ],
    status: "Testing",
    publishStatus: "published",
    applicationAreas: [
      "Hands-free workstation navigation",
      "Accessibility-oriented desktop assistance",
      "Developer macro and workflow triggering",
    ],
    futureImprovements: [
      "Offline local speech model support",
      "Custom user-defined macro workflows",
      "Cross-platform window management adapters",
    ],
    relatedProjectSlugs: ["aura-dx", "smart-document-verification"],
    visualizationType: "voice-assistant",
  },
  {
    slug: "stock-trend-analyzer",
    name: "Stock Trend Analyzer",
    tagline: "Financial Analytics, Technical Indicators & Market Visualization",
    description:
      "A Python-powered analytical workspace computing moving averages, momentum indicators and historical volatility visuals for structured market research.",
    problemStatement:
      "Raw price series make it difficult to compare multi-timeframe trend shifts, momentum divergences and risk volatility consistently across equities.",
    proposedSolution:
      "A clean analytical pipeline computing transparent technical indicators (SMA, EMA, RSI, MACD, volatility bands) and interactive comparative charts for educational and analytical market study.",
    technologyDomains: [
      "Financial analytics",
      "Market visualization",
      "Python",
      "Technical indicators",
    ],
    technologyStack: ["Python", "Pandas / NumPy", "Technical Indicator Engines", "Interactive Charts"],
    architecture: [
      "Historical OHLCV market data normalization layer",
      "Deterministic technical indicator computation engine",
      "Multi-timeframe comparative chart workspace",
      "Structured summary metrics for research review",
    ],
    status: "Testing",
    publishStatus: "published",
    applicationAreas: [
      "Quantitative market research",
      "Technical indicator visualization",
      "Educational financial analytics",
    ],
    futureImprovements: [
      "Backtesting strategy parameter explorer",
      "Sector correlation heatmaps",
      "Portfolio risk drawdown simulator",
    ],
    relatedProjectSlugs: ["aura-dx", "digital-twin-systems"],
    visualizationType: "stock-trend",
    disclaimer:
      "Analytical research tool only. Does not constitute investment advice, brokerage services or guaranteed financial predictions.",
  },
  {
    slug: "digital-twin-systems",
    name: "Digital Twin Systems",
    tagline: "Virtual Engineering Environments & Real-Time Industrial Simulation",
    description:
      "Modular WebGL and Three.js virtual engineering environments designed to mirror sensor inputs, simulate operating parameters and visualize physical systems in real time.",
    problemStatement:
      "Tabular telemetry hides spatial context — making it harder for engineers to pinpoint thermal hotspots, sensor placement and subsystem interactions.",
    proposedSolution:
      "Interactive browser-accessible 3D digital twin modules linking geometry assemblies with live or simulated sensor streams, alert states and parameter sliders.",
    technologyDomains: [
      "Virtual engineering environments",
      "Real-time visualization",
      "Industrial simulation",
      "Sensor integration",
    ],
    technologyStack: ["Three.js", "React Three Fiber", "TypeScript", "WebSockets", "Next.js"],
    architecture: [
      "Modular procedural and CAD-ready 3D scene composition",
      "Normalized telemetry state store supporting live or simulated feeds",
      "Color-mapped thermal, load and operational alert shaders",
      "Responsive camera inspection and lightweight fallback views",
    ],
    status: "Under Development",
    publishStatus: "published",
    applicationAreas: [
      "Industrial equipment visualization",
      "Smart city infrastructure simulation",
      "Thermal and mechanical prototyping inspection",
      "Interactive engineering education",
    ],
    futureImprovements: [
      "Historical telemetry playback scrubbing",
      "glTF / CAD pipeline ingestion",
      "Multi-user collaborative inspection annotations",
    ],
    relatedProjectSlugs: ["factory-guardian-ai", "interactive-smart-city"],
    visualizationType: "digital-twin",
  },
];

export function getProjectBySlug(slug: string): PublicProject | undefined {
  return PUBLIC_PROJECTS.find((p) => p.slug === slug);
}
