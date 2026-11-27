import type { SolutionCategory } from "@/types";

export const SOLUTION_CATEGORIES: SolutionCategory[] = [
  {
    slug: "ai-and-machine-learning",
    title: "Artificial Intelligence and Machine Learning",
    shortTitle: "AI & Machine Learning",
    summary:
      "Intelligent assistants, multi-agent systems, predictive analytics and computer vision engineered for practical workflows.",
    detailedExplanation:
      "RAVS TECH builds structured AI and ML solutions grounded in verifiable data pipelines, human oversight and clear operational boundaries. From multi-agent decision support to predictive sensor modeling, every system is architected for reliability and transparency.",
    offerings: [
      "AI assistants",
      "Predictive analytics",
      "Machine learning models",
      "Computer vision",
      "Intelligent decision-support systems",
      "Generative AI integrations",
      "Multi-agent AI systems",
    ],
    applications: [
      "Automated research and technical briefing workflows",
      "Equipment anomaly scoring and condition tracking",
      "Document OCR and structured verification pipelines",
      "Financial and operational trend exploration",
    ],
    technologies: [
      "Python",
      "Large Language Models",
      "RAG Pipelines",
      "Scikit-Learn",
      "OpenCV",
      "TypeScript APIs",
    ],
    relatedProjectSlugs: [
      "aura-dx",
      "factory-guardian-ai",
      "smart-document-verification",
      "stock-trend-analyzer",
    ],
    iconName: "BrainCircuit",
    status: "published",
  },
  {
    slug: "robotics-and-automation",
    title: "Robotics and Automation",
    shortTitle: "Robotics & Automation",
    summary:
      "Robotic prototypes, sensor-driven automation and embedded control systems bridging software and physical motion.",
    detailedExplanation:
      "We combine mechanical prototyping, microcontroller firmware and intelligent sensor integration to construct functional robotic assemblies and automated control concepts tailored for research, demonstration and iterative engineering.",
    offerings: [
      "Robotic prototypes",
      "Sensor-based automation",
      "Intelligent robotic control",
      "Industrial automation concepts",
      "Autonomous system development",
      "Embedded control systems",
    ],
    applications: [
      "Autonomous mobile and inspection prototypes",
      "Closed-loop actuator and sensor test rigs",
      "Automated environmental and safety response concepts",
      "Hardware-in-the-loop engineering demonstrations",
    ],
    technologies: ["ESP32", "C/C++ Firmware", "ROS Concepts", "PWM & Servo Control", "Sensor Fusion"],
    relatedProjectSlugs: ["interactive-smart-city", "factory-guardian-ai"],
    disclaimer:
      "Robotics and automation engagements currently focus on functional engineering prototypes and proof-of-concept systems rather than certified production-line machinery.",
    iconName: "Bot",
    status: "published",
  },
  {
    slug: "internet-of-things",
    title: "Internet of Things",
    shortTitle: "Internet of Things",
    summary:
      "ESP32 sensor networks, connected hardware nodes and real-time telemetry dashboards.",
    detailedExplanation:
      "From microcontroller firmware and sensor conditioning to cloud ingestion and live web interfaces, RAVS TECH delivers end-to-end connected device architectures designed for visibility and reliability.",
    offerings: [
      "ESP32 development",
      "Sensor networks",
      "Remote monitoring",
      "Real-time dashboards",
      "Smart devices",
      "Connected hardware systems",
    ],
    applications: [
      "Remote temperature, vibration and electrical monitoring",
      "Smart urban lighting, traffic and parking prototypes",
      "Thermal protection and smart cooling devices",
      "Connected automotive monitoring prototypes",
    ],
    technologies: ["ESP32", "MQTT", "WebSockets", "REST APIs", "Time-Series Storage", "Next.js Dashboards"],
    relatedProjectSlugs: [
      "interactive-smart-city",
      "iot-brake-monitoring",
      "smart-domestic-projector",
      "factory-guardian-ai",
    ],
    iconName: "Cpu",
    status: "published",
  },
  {
    slug: "software-engineering",
    title: "Software Engineering",
    shortTitle: "Software Engineering",
    summary:
      "Full-stack web applications, desktop utilities, APIs, databases and tailored operational dashboards.",
    detailedExplanation:
      "We design and engineer scalable software platforms using modern TypeScript, React, Next.js, Python and PostgreSQL stacks — emphasizing security, clean interfaces, structured testing and maintainable codebases.",
    offerings: [
      "Website development",
      "Full-stack applications",
      "Desktop applications",
      "API development",
      "Database systems",
      "Business dashboards",
      "Custom software solutions",
    ],
    applications: [
      "Interactive corporate websites and client portals",
      "Executive dashboards and internal CRM workflows",
      "Document authentication and verification portals",
      "Voice-assisted desktop productivity tools",
    ],
    technologies: ["Next.js", "React", "TypeScript", "Tailwind CSS", "PostgreSQL", "Python", "REST / Webhooks"],
    relatedProjectSlugs: [
      "smart-document-verification",
      "voice-controlled-desktop-assistant",
      "aura-dx",
      "stock-trend-analyzer",
    ],
    iconName: "Code2",
    status: "published",
  },
  {
    slug: "industrial-technology",
    title: "Industrial Technology",
    shortTitle: "Industrial Technology",
    summary:
      "Machine monitoring concepts, predictive maintenance models, digital twins and utilization analytics.",
    detailedExplanation:
      "RAVS TECH develops conceptual industrial observability systems and interactive digital twins that help engineering teams monitor machine health parameters, simulate fault scenarios and analyze operational utilization.",
    offerings: [
      "Machine monitoring",
      "Predictive maintenance",
      "Industrial safety monitoring",
      "Digital twins",
      "Industrial data analytics",
      "Machine utilization systems",
    ],
    applications: [
      "Multi-sensor machine telemetry monitoring",
      "Virtual 3D digital twin inspection",
      "Utilization and downtime visibility dashboards",
      "Safety interlock and alert prototyping",
    ],
    technologies: ["Industrial IoT", "ESP32", "Three.js Digital Twins", "Anomaly Detection", "PostgreSQL"],
    relatedProjectSlugs: ["factory-guardian-ai", "digital-twin-systems"],
    disclaimer:
      "Industrial technology offerings represent engineering prototypes, monitoring concepts and digital twin models; they are not presented as certified industrial safety or PLC compliance systems.",
    iconName: "Factory",
    status: "published",
  },
  {
    slug: "academic-engineering-solutions",
    title: "Academic and Engineering Project Solutions",
    shortTitle: "Academic & Engineering Support",
    summary:
      "Ethical technical consultation, prototype mentoring, hardware-software integration and documentation guidance.",
    detailedExplanation:
      "We partner with engineering students, faculty and academic teams to strengthen practical engineering capability through structured consultation, prototyping support, debugging sessions and technical documentation guidance.",
    offerings: [
      "Technical project consultation",
      "Engineering prototype development",
      "Software and hardware integration",
      "Technical documentation",
      "Research assistance",
      "Project demonstrations",
      "Educational engineering support",
    ],
    applications: [
      "Capstone hardware-software architecture reviews",
      "Embedded and IoT prototype bring-up mentorship",
      "Interactive engineering demonstrations and viva preparation",
      "Structured system design and testing documentation",
    ],
    technologies: ["Embedded Systems", "Python", "Web Dashboards", "IoT Sensors", "CAD & Prototyping"],
    relatedProjectSlugs: [
      "interactive-smart-city",
      "iot-brake-monitoring",
      "voice-controlled-desktop-assistant",
    ],
    disclaimer:
      "Academic Integrity Policy: RAVS TECH strictly supports legitimate academic learning, technical mentorship and collaborative engineering guidance. We do not offer impersonation or dishonest academic submissions.",
    iconName: "GraduationCap",
    status: "published",
  },
  {
    slug: "product-design-and-prototyping",
    title: "Product Design and Prototyping",
    shortTitle: "Product Design & Prototyping",
    summary:
      "Concept engineering, mechanical design, enclosures, hardware integration and iterative testing.",
    detailedExplanation:
      "Our engineering and mobility discipline bridges digital concepts and physical artifacts — taking product ideas through mechanical design, thermal planning, enclosure fabrication, electronics integration and iterative bench testing.",
    offerings: [
      "Product concept development",
      "Mechanical design",
      "Hardware integration",
      "Enclosure development",
      "Functional prototypes",
      "Testing and refinement",
    ],
    applications: [
      "Custom device enclosures and thermal airflow assemblies",
      "Mobility and mechanical sensor mounting prototypes",
      "Consumer electronics enhancement prototypes",
      "Bench-tested functional proof-of-concept hardware",
    ],
    technologies: ["Mechanical CAD", "Thermal Design", "Embedded Electronics", "Rapid Prototyping"],
    relatedProjectSlugs: ["smart-domestic-projector", "iot-brake-monitoring"],
    iconName: "Wrench",
    status: "published",
  },
  {
    slug: "research-and-development",
    title: "Research and Development",
    shortTitle: "Research & Development",
    summary:
      "Emerging technologies, experimental engineering and proof-of-concept intelligent infrastructure.",
    detailedExplanation:
      "RAVS TECH invests in continuous cross-disciplinary research across multi-agent AI, spatial digital twins, connected mobility and intelligent infrastructure — validating novel concepts through working technical prototypes.",
    offerings: [
      "Emerging technologies",
      "Experimental engineering",
      "Proof-of-concept systems",
      "Intelligent infrastructure",
      "Future technology research",
    ],
    applications: [
      "Autonomous decision-intelligence research testbeds",
      "Interactive digital twin simulation frameworks",
      "Next-generation urban and mobility sensor concepts",
      "Custom feasibility and experimental studies",
    ],
    technologies: ["Multi-Agent AI", "WebGL / Three.js", "Edge Computing", "Experimental Hardware"],
    relatedProjectSlugs: ["aura-dx", "digital-twin-systems", "interactive-smart-city"],
    iconName: "FlaskConical",
    status: "published",
  },
];

export function getSolutionBySlug(slug: string): SolutionCategory | undefined {
  return SOLUTION_CATEGORIES.find((s) => s.slug === slug);
}
