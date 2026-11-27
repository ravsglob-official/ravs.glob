import { COMPANY_INFO, ENGINEERING_PROCESS_STEPS, OFFICIAL_EXECUTIVES } from "@/config/company";
import { PUBLIC_PROJECTS } from "@/data/projects";
import { SOLUTION_CATEGORIES } from "@/data/solutions";
import { TECHNOLOGY_NODES } from "@/data/technologies";

export interface AssistantReply {
  text: string;
  links?: { label: string; href: string }[];
  suggestedAction?: "open_wizard" | "open_connect";
}

/**
 * Rule-based RAVS INTELLIGENCE assistant grounded strictly in verified public
 * RAVS TECH data. Extensible for future server-side LLM integration with
 * guardrails, rate limiting and strict public-data isolation.
 */
export function generateAssistantReply(input: string): AssistantReply {
  const q = input.trim().toLowerCase();

  if (!q) {
    return {
      text: "Hello! I am RAVS INTELLIGENCE, the automated rule-based guide for RAVS TECH. Ask me about our services, technologies, engineering projects, Innovation Lab, leadership or how to submit a project enquiry.",
      links: [
        { label: "Explore Solutions", href: "/solutions" },
        { label: "Start a Project", href: "/enquiry" },
      ],
    };
  }

  // Never access private client or executive records
  if (
    q.includes("password") ||
    q.includes("admin") ||
    q.includes("revenue") ||
    q.includes("profit") ||
    q.includes("client list") ||
    q.includes("phone number") ||
    q.includes("whatsapp number")
  ) {
    return {
      text: "RAVS INTELLIGENCE only accesses verified public RAVS TECH information. Private client enquiries, financial records and executive notification details are protected and never exposed publicly. To start a project or track your own enquiry securely, use RAVS CONNECT.",
      links: [
        { label: "Start a Project", href: "/enquiry" },
        { label: "Track My Enquiry", href: "/track" },
      ],
    };
  }

  if (q.includes("leader") || q.includes("founder") || q.includes("ceo") || q.includes("cto") || q.includes("team")) {
    const names = OFFICIAL_EXECUTIVES.map(
      (e) => `${e.name} (${e.roleCode})`
    ).join(", ");
    return {
      text: `RAVS TECH is led by five co-founders — "${COMPANY_INFO.secondaryTagline}": ${names}. All client enquiries are routed centrally through RAVS CONNECT so you never have to choose between executives.`,
      links: [
        { label: "View Leadership Network", href: "/leadership" },
        { label: "Start a Project", href: "/enquiry" },
      ],
    };
  }

  if (q.includes("quote") || q.includes("quotation") || q.includes("price") || q.includes("cost") || q.includes("budget")) {
    return {
      text: "To request a customized quotation in INR, submit your technical requirements through the 5-Step Project Enquiry Wizard. Our leadership reviews your scope and prepares a transparent itemized quotation covering components, software, hardware and milestones.",
      links: [{ label: "Request a Quotation", href: "/enquiry?intent=Request%20a%20Quotation" }],
      suggestedAction: "open_wizard",
    };
  }

  if (q.includes("lab") || q.includes("simulat") || q.includes("demo") || q.includes("playground")) {
    return {
      text: "The RAVS Innovation Lab features six interactive engineering simulations: Neural Network Explorer, Smart City Control Centre, Industrial Machine Digital Twin, AI Decision Intelligence, Intelligent Cooling System and Brake Temperature Monitoring. All public demos are clearly labeled simulations.",
      links: [{ label: "Enter Innovation Lab", href: "/innovation-lab" }],
    };
  }

  if (q.includes("process") || q.includes("workflow") || q.includes("how do you work") || q.includes("steps")) {
    const summary = ENGINEERING_PROCESS_STEPS.map(
      (s) => `${s.number} ${s.title}`
    ).join(" → ");
    return {
      text: `RAVS TECH follows a 9-stage engineering lifecycle: ${summary}.`,
      links: [
        { label: "Read About Our Process", href: "/about" },
        { label: "Start a Project", href: "/enquiry" },
      ],
    };
  }

  if (q.includes("academic") || q.includes("student") || q.includes("college") || q.includes("capstone")) {
    return {
      text: "RAVS TECH supports legitimate academic learning through technical consultation, engineering prototype mentorship, hardware-software integration guidance and documentation reviews. We uphold strict academic integrity and do not participate in impersonation or dishonest submissions.",
      links: [
        { label: "Academic & Engineering Solutions", href: "/solutions/academic-engineering-solutions" },
        { label: "Submit Academic Enquiry", href: "/enquiry?category=Academic%20Project" },
      ],
    };
  }

  if (q.includes("project") || q.includes("aura") || q.includes("factory") || q.includes("brake") || q.includes("projector") || q.includes("city")) {
    const matched = PUBLIC_PROJECTS.find(
      (p) =>
        q.includes(p.name.toLowerCase()) ||
        p.slug.split("-").some((w) => w.length > 3 && q.includes(w))
    );
    if (matched) {
      return {
        text: `${matched.name} (${matched.status}) — ${matched.tagline}. ${matched.description}`,
        links: [
          { label: `Inspect ${matched.name}`, href: `/projects/${matched.slug}` },
          { label: "View All Projects", href: "/projects" },
        ],
      };
    }
    return {
      text: `Our public portfolio showcases ${PUBLIC_PROJECTS.length} engineering initiatives including AURA DX, FactoryGuardian AI, Interactive Smart City, Smart Domestic Projector, IoT Brake Monitoring, Smart Document Verification, Voice-Controlled Desktop Assistant, Stock Trend Analyzer and Digital Twin Systems.`,
      links: [{ label: "Explore Project Portfolio", href: "/projects" }],
    };
  }

  if (q.includes("tech") || q.includes("ai") || q.includes("iot") || q.includes("robot") || q.includes("embedded") || q.includes("software")) {
    const matchedTech = TECHNOLOGY_NODES.find((t) =>
      q.includes(t.name.toLowerCase()) || q.includes(t.shortLabel.toLowerCase())
    );
    if (matchedTech) {
      return {
        text: `${matchedTech.name}: ${matchedTech.description}`,
        links: [
          { label: `Explore ${matchedTech.name}`, href: `/technologies/${matchedTech.slug}` },
          { label: "3D Technology Universe", href: "/technologies" },
        ],
      };
    }
    const matchedSol = SOLUTION_CATEGORIES.find((s) =>
      q.includes(s.shortTitle.toLowerCase())
    );
    if (matchedSol) {
      return {
        text: `${matchedSol.title}: ${matchedSol.summary}`,
        links: [{ label: `View ${matchedSol.shortTitle}`, href: `/solutions/${matchedSol.slug}` }],
      };
    }
    return {
      text: "RAVS TECH works across 10 core domains: Artificial Intelligence, Machine Learning, Robotics, Industrial Automation, Internet of Things, Embedded Systems, Software Engineering, Digital Twins, Computer Vision and R&D.",
      links: [
        { label: "Explore 3D Technology Universe", href: "/technologies" },
        { label: "Browse All Solutions", href: "/solutions" },
      ],
    };
  }

  if (q.includes("contact") || q.includes("email") || q.includes("location") || q.includes("coimbatore") || q.includes("track")) {
    return {
      text: `RAVS TECH is based in ${COMPANY_INFO.location}. For automated enquiry tracking and unified executive review, submit via RAVS CONNECT. You can also reach us by direct email at ${COMPANY_INFO.publicEmail} (note: direct emails do not trigger the automated website workflow).`,
      links: [
        { label: "Contact Page", href: "/contact" },
        { label: "Track My Enquiry", href: "/track" },
      ],
    };
  }

  return {
    text: `${COMPANY_INFO.name} (${COMPANY_INFO.location}) — ${COMPANY_INFO.description} Let me know if you want to explore our technologies, services, projects, Innovation Lab, leadership or start a new project enquiry.`,
    links: [
      { label: "Start a Project", href: "/enquiry" },
      { label: "Explore Solutions", href: "/solutions" },
      { label: "Enter Innovation Lab", href: "/innovation-lab" },
    ],
  };
}
