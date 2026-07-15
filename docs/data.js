const AI_SHARE = {
  before: {
    explicitPct: (7 / 317) * 100,
    eitherPct: (29 / 317) * 100,
    n: 317,
    label: "Oct 2021–Sep 2022\n(pre-ChatGPT)",
  },
  after: {
    explicitPct: (15 / 278) * 100,
    eitherPct: (27 / 278) * 100,
    n: 278,
    label: "Jul 2026\n(current)",
  },
};

const SIGNIFICANCE = {
  explicit: { pValue: 0.0495, significant: true },
  either: { pValue: 0.888, significant: false },
};

const TERM_COUNTS = {
  before: {
    explicit: { "machine learning": 6, "ai": 4, "artificial intelligence": 1 },
    automation: { "automation": 34, "automated": 13, "rpa": 5 },
  },
  after: {
    explicit: {
      "ai": 46, "machine learning": 10, "ai tools": 9, "chatgpt": 3,
      "artificial intelligence": 2, "llm": 1, "large language model": 1, "prompting": 1, "prompt engineering": 1, "ai-powered": 1,
    },
    automation: { "automation": 20, "automated": 10 },
  },
};

// Sum of PSA employment across the 6 PSIC industry groups closest to the
// sampled job categories (info & comms, professional/scientific/technical,
// financial & insurance, admin & support, education, human health), not
// total economy-wide employment.
const PSA_SERIES = {
  years: ["2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"],
  total: [4516.679, 4830.761, 4603.07, 5275.621, 5793.818, 6117.485, 6539.583, 6861.823],
};


const EXAMPLE = {
  archived: {
    era: "Nov 2021 · pre-ChatGPT",
    title: "Content Writer | MMI",
    company: "M2.0 Communications Inc.",
    responsibilities: [
      "Create content for newsletters and the company website, including data-driven feature writing about NLP research.",
      "Edit and fact-check content from team members and freelancers.",
      "Plan social media content; write and edit LinkedIn posts.",
      "Manage the company website; build and maintain content pages.",
      "Create and edit marketing collateral; participate in video creation.",
    ],
    qualifications: [
      "A bias towards data-driven storytelling",
      "Outstanding copywriting and editing skills",
      "3+ years content marketing experience (a plus)",
      "2+ years journalism experience (a plus)",
      "An obsession for re-writing, a stomach for revisions",
    ],
  },
  llm: {
    era: "Rewritten using Claude Sonnet 5, grounded in real 2026 postings",
    title: "Content Writer | MMI",
    responsibilities: [
      "Create content for newsletters and the company website, including data-driven feature writing about NLP research.",
      "Edit and fact-check content from team members and freelancers.",
      "Plan social media content; write and edit LinkedIn posts.",
      {
        text: "Apply AI tools to accelerate research and first drafts, with human editorial review before anything publishes.",
        source: {
          company: "Streamlined Campaigns",
          title: "Junior Multimedia Designer",
          snippet: "Apply AI tools to explore creative options, accelerate workflows, and enhance design output.",
        },
      },
      "Manage the company website; create and edit marketing collateral.",
    ],
    qualifications: [
      "Outstanding copywriting and editing skills",
      {
        text: "Bonus for familiarity with AI tools such as ChatGPT or Claude for research and first drafts, not a requirement.",
        source: {
          company: "11Lux, Inc",
          title: "Social Media Content Strategist",
          snippet: "Bonus for familiarity with tools such as Runway, VEO or Flow, ChatGPT, or Claude. Strong editorial judgment.",
        },
      },
      "3+ years content marketing experience (a plus)",
      "2+ years journalism experience (a plus)",
      "An obsession for re-writing, a stomach for revisions",
    ],
  },
  actual: {
    era: "Jul 2026 · closest real match (not the same role)",
    note: "No current content-writer posting turned up in this scrape at all. This is the closest analog, marketing ops.",
    title: "Growth Marketing Associate",
    company: "Thumbtack Philippines",
    responsibilities: [
      "Build and execute marketing campaigns across email, push, in-app.",
      "Run A/B tests to identify key levers of growth.",
      "Report on engagement program impact, iterate on learnings.",
      "Enforce marketing messaging best practices across channels.",
      "Optimize marketing operations processes for efficient deployment.",
    ],
    qualifications: [
      "1–3+ years marketing experience (lifecycle/engagement/ops)",
      "Experience with ESPs and/or Iterable or Pardot (marketing automation)",
      "Ability to pick up new processes and technologies quickly",
      "Excellent project management and communication skills",
      "Precise attention to detail",
    ],
  },
  takeaway:
    "Grounded in real 2026 postings instead of free-form guessing, the predicted rewrite stays close to the original ad, with AI tools added as one bonus qualification among several, not a role overhaul. That matches the pattern across the real dataset: AI mentions tend to sit inside otherwise unchanged job descriptions. The real 2026 posting closest to this role still doesn't mention AI at all outside company boilerplate, since no content-writer posting turned up in this scrape.",
};
