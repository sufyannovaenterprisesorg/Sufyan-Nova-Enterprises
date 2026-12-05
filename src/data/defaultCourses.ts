import type { CourseItem, PromoCoupon } from '../types';

export const DEFAULT_COUPONS: PromoCoupon[] = [
  {
    code: 'NOVA25',
    discountPercent: 25,
    description: '25% Launch Welcome Scholarship Discount across all self-paced courses.',
    appliesTo: 'All',
    active: true,
  },
  {
    code: 'SCHOLAR50',
    discountPercent: 50,
    description: '50% Merit & Rural Scholar Reduction on test prep & admissions blueprints.',
    appliesTo: 'Courses',
    active: true,
  },
];

export const DEFAULT_COURSES: CourseItem[] = [
  {
    id: 'course-ielts-mastery',
    title: 'IELTS Academic & General Mastery',
    category: 'IELTS',
    level: 'All Levels',
    priceUsd: 39,
    originalPriceUsd: 65,
    discountLabel: '40% Scholar Discount',
    badge: 'Band 8.0+ Track',
    duration: '6 Weeks Self-Paced + Unlimited AI Mocks',
    summary:
      'Complete four-module IELTS preparation engineered for non-native scholars—combining precision Task 1 & Task 2 essay structures, reading inference speed drills, and AI band-scored mock exams.',
    deliverables: [
      '4 structured modules across Reading, Listening, Writing & Speaking',
      'Unlimited AI-evaluated IELTS Mock Exams with Band 0–9 breakdown',
      'Downloadable Task 2 Argument Architecture & Lexical Upgrade Vault',
      'Speaking Part 2–3 cue-card frameworks with sample Band 8.5 responses',
    ],
    syllabusModules: [
      {
        id: 'ielts-m1',
        title: 'Module 1: Reading Precision & True/False/Not Given Logic',
        duration: 'Week 1–2',
        summary: 'Eliminate skimming traps with keyword anchoring and paragraph-mapping drills.',
        lessons: [
          '1.1 Skimming vs. Structural Mapping in Academic Passages',
          '1.2 Mastering True / False / Not Given & Yes / No / Not Given',
          '1.3 Matching Headings Without Re-Reading Full Paragraphs',
        ],
      },
      {
        id: 'ielts-m2',
        title: 'Module 2: Listening Signal Tracking & Distractor Defense',
        duration: 'Week 2–3',
        summary: 'Predict grammatical forms and neutralize speaker self-corrections across Parts 1–4.',
        lessons: [
          '2.1 Signposting Words & Self-Correction Distractors',
          '2.2 Multi-Speaker Academic Discussion Synthesis (Part 3–4)',
        ],
      },
      {
        id: 'ielts-m3',
        title: 'Module 3: Writing Task 1 Data Synthesis & Task 2 Cohesion',
        duration: 'Week 4–5',
        summary: 'Build cohesive topic sentences, trend overviews, and balanced thesis extensions.',
        lessons: [
          '3.1 Task 1 Academic Overviews (Charts, Maps & Processes)',
          '3.2 Task 2 Four-Paragraph Cohesion & Topic Sentence Engineering',
          '3.3 Grammar Range & Academic Collocations Without Template Cliches',
        ],
      },
      {
        id: 'ielts-m4',
        title: 'Module 4: Speaking Fluency & Analytical Part 3 Extensions',
        duration: 'Week 6',
        summary: 'Speak naturally with structured 2-minute narratives and abstract policy extensions.',
        lessons: [
          '4.1 Cue-Card Narrative Anchoring (Part 2)',
          '4.2 Abstract Argumentation & Nuance Markers (Part 3)',
        ],
      },
    ],
    resources: [
      {
        id: 'ielts-res-1',
        title: 'IELTS Writing Task 2 Band 8+ Architecture Guide',
        format: 'PDF Guide',
        summary: 'Paragraph blueprints, thesis formulas, and high-value academic collocations.',
        contentMarkdown: `# IELTS Writing Task 2 Band 8+ Architecture\n\n## Core Essay Structure (250–290 Words)\n1. **Introduction (2 sentences)**: Paraphrase the prompt neutrally + state an unambiguous position.\n2. **Body Paragraph 1 (Topic + Mechanism + Concrete Example)**: Lead with your clearest claim, explain *why* it operates socially/economically, and illustrate cleanly.\n3. **Body Paragraph 2 (Counterbalance or Second Pillar)**: Deepen nuance rather than repeating adjectives.\n4. **Conclusion**: Synthesize your core logic without introducing fresh arguments.\n\n## Cohesion Checklist\n- Replace generic openers ("Firstly, secondly, in a nutshell") with conceptual transitions ("This shift is particularly visible when...", "Nevertheless, structural barriers remain...").\n- Maintain one central idea per body paragraph.`,
      },
      {
        id: 'ielts-res-2',
        title: 'IELTS Reading Trap & Speed Checklist',
        format: 'Checklist',
        summary: 'Pre-exam diagnostic steps for matching headings and inference questions.',
        contentMarkdown: `# IELTS Reading Trap & Speed Checklist\n\n- **60-Minute Allocation**: 17 mins Passage 1, 20 mins Passage 2, 23 mins Passage 3.\n- **True vs. False vs. Not Given**:\n  - *TRUE*: Statement agrees with meaning (paraphrased).\n  - *FALSE*: Passage explicitly states the **opposite**.\n  - *NOT GIVEN*: The specific comparison or claim is absent, even if surrounding topic words match.\n- Underline Proper Nouns, Dates, and Negatives ("rarely", "exclusively", "failed to") first.`,
      },
    ],
    mockExamConfig: {
      enabled: true,
      examType: 'IELTS',
      defaultDurationMinutes: 20,
      targetScoreLabel: 'Band 0.0 – 9.0',
    },
    feeWaiverAvailable: true,
    active: true,
    sortOrder: 1,
  },
  {
    id: 'course-det-fasttrack',
    title: 'Duolingo English Test (DET) Fast-Track',
    category: 'DET',
    level: 'All Levels',
    priceUsd: 29,
    originalPriceUsd: 49,
    discountLabel: '41% Launch Offer',
    badge: '135+ Score Strategy',
    duration: '3 Weeks Intensive + AI Simulators',
    summary:
      'High-speed preparation for US and global university DET thresholds (125–145)—covering adaptive Read & Complete, Interactive Reading, Listen & Type, and 5-minute Writing Sample tactics.',
    deliverables: [
      'Complete walkthrough of all 14 adaptive DET question formats',
      'Unlimited AI DET Mock Exams scored on the 10–160 subscore scale',
      'Adaptive Vocabulary & Read-and-Select root-pattern deck',
      'Camera, audio, and proctoring compliance readiness checklist',
    ],
    syllabusModules: [
      {
        id: 'det-m1',
        title: 'Module 1: Adaptive Mechanics & Read-and-Complete Precision',
        duration: 'Week 1',
        summary: 'Understand how CAT difficulty adapts and maximize C-test word-completion accuracy.',
        lessons: [
          '1.1 How DET Adaptive Scoring Scales Literacy & Comprehension',
          '1.2 C-Test Context Clues, Affixes & Function Word Recovery',
        ],
      },
      {
        id: 'det-m2',
        title: 'Module 2: Interactive Reading & Interactive Listening',
        duration: 'Week 2',
        summary: 'Rapid passage highlight-and-summarize tactics under tight 7-minute clocks.',
        lessons: [
          '2.1 Highlight-the-Answer Precision Without Over-Selecting',
          '2.2 Summarize the Conversation in 75 Seconds Cleanly',
        ],
      },
      {
        id: 'det-m3',
        title: 'Module 3: Production Tasks — Speaking & Writing Samples',
        duration: 'Week 3',
        summary: 'Deliver dense, cohesive spoken and written responses for admissions committees.',
        lessons: [
          '3.1 Photo Description Using Spatial Anchor Templates',
          '3.2 5-Minute Writing Sample Clarity & Complexity Ratio',
        ],
      },
    ],
    resources: [
      {
        id: 'det-res-1',
        title: 'DET 135+ Adaptive Strategy & Subscore Playbook',
        format: 'PDF Guide',
        summary: 'Tactical pacing across Production, Literacy, Conversation, and Comprehension.',
        contentMarkdown: `# DET 135+ Subscore Playbook\n\n## Subscore Priorities\n- **Literacy + Comprehension**: Driven by Read & Complete, Read & Select, and Interactive Reading.\n- **Production**: Driven by Write About the Photo (aim for 3 dense, compound sentences in 60s), Interactive Writing, and Read/Speak About the Topic.\n\n## Golden Proctoring Rules\n- Keep eyes fixed squarely on the screen (never glance downward at notes or second monitors).\n- Close every background menu bar utility and grammar overlay before launching.`,
      },
    ],
    mockExamConfig: {
      enabled: true,
      examType: 'DET',
      defaultDurationMinutes: 15,
      targetScoreLabel: 'Score 10 – 160',
    },
    feeWaiverAvailable: true,
    active: true,
    sortOrder: 2,
  },
  {
    id: 'course-sat-digital',
    title: 'SAT Digital Prep Intensive',
    category: 'SAT',
    level: 'Intermediate',
    priceUsd: 45,
    originalPriceUsd: 79,
    discountLabel: '43% Scholar Rate',
    badge: '1500+ Digital SAT',
    duration: '8 Weeks + Adaptive AI Practice',
    summary:
      'Master the College Board Digital SAT with Desmos graphing shortcuts, Reading & Writing rhetorical synthesis, Standard English Conventions rules, and adaptive module pacing.',
    deliverables: [
      'Module-by-module Reading & Writing + Math mastery syllabus',
      'Unlimited AI Digital SAT Mock Assessments (400–1600 projection)',
      'Desmos Regression & Algebraic Speed Cheat Sheet',
      'High-yield Grammar Punctuation & Transition Rules Vault',
    ],
    syllabusModules: [
      {
        id: 'sat-m1',
        title: 'Module 1: Craft, Structure & Command of Evidence',
        duration: 'Week 1–2',
        summary: 'Deconstruct short-passage arguments, Words-in-Context, and dual-text synthesis.',
        lessons: [
          '1.1 Words-in-Context: Tone & Collocation Elimination',
          '1.2 Quantitative & Textual Command of Evidence Drills',
        ],
      },
      {
        id: 'sat-m2',
        title: 'Module 2: Standard English Conventions & Rhetorical Synthesis',
        duration: 'Week 3–4',
        summary: 'Lock in 100% accuracy on clause boundaries, modifiers, and student-notes prompts.',
        lessons: [
          '2.1 Clause Boundaries (Semicolons, Colons, Em-Dashes)',
          '2.2 Modifiers, Subject-Verb Agreement & Bullet-Note Goals',
        ],
      },
      {
        id: 'sat-m3',
        title: 'Module 3: Digital Math, Desmos Speed & Hard-Module Geometry',
        duration: 'Week 5–8',
        summary: 'Solve systems, quadratics, exponential growth, and circle theorems at top speed.',
        lessons: [
          '3.1 Desmos Sliders, Regressions & System Intersections',
          '3.2 Module 2 High-Difficulty Quadratics, Constants & Triangles',
        ],
      },
    ],
    resources: [
      {
        id: 'sat-res-1',
        title: 'SAT Punctuation & Desmos Formula Sheet',
        format: 'Template',
        summary: 'Concise reference covering clause boundary rules and Desmos shortcuts.',
        contentMarkdown: `# Digital SAT Quick Reference Vault\n\n## Standard English Conventions\n- **Period = Semicolon = Comma + FANBOYS**: Join two independent clauses.\n- **Colon**: Independent clause MUST precede the colon; explanation/list follows.\n- **Dangling Modifier**: The noun immediately following the opening comma MUST perform the action.\n\n## Desmos Power Moves\n- Use \`y1 ~ mx1 + b\` regression on tables to find slope/intercept instantaneously.\n- Convert "no solution" linear systems by comparing equal slopes with distinct y-intercepts.`,
      },
    ],
    mockExamConfig: {
      enabled: true,
      examType: 'SAT',
      defaultDurationMinutes: 25,
      targetScoreLabel: 'Score 400 – 1600',
    },
    feeWaiverAvailable: true,
    active: true,
    sortOrder: 3,
  },
  {
    id: 'course-global-admissions',
    title: 'Global University Admissions & Scholarship Blueprint',
    category: 'Admissions',
    level: 'All Levels',
    priceUsd: 49,
    originalPriceUsd: 89,
    discountLabel: 'Scholarship Season Rate',
    badge: 'Full-Aid Playbook',
    duration: 'Self-Paced + Essay Rubric Simulator',
    summary:
      'Built specifically for international and rural applicants seeking need-based aid and merit scholarships across Common App, Scoir, and DreamApply—featuring MOI fee-waiver templates and narrative workshops.',
    deliverables: [
      'Complete Common App, Scoir & DreamApply architecture blueprints',
      'AI Admissions Essay & Profile Rubric Grader inside Dashboard',
      'MOI Letter, Counselor Recommendation & CSS Fee-Waiver templates',
      '10-item Extracurricular Impact Framing Checklist',
    ],
    syllabusModules: [
      {
        id: 'adm-m1',
        title: 'Module 1: Balanced University List & Aid Targeting',
        duration: 'Week 1',
        summary: 'Identify need-blind, full-demonstrated-need, and merit scholarship institutions.',
        lessons: [
          '1.1 Decoding Net Cost Calculators & International Aid Policies',
          '1.2 Securing Fee Waivers via Common App & MOI Documentation',
        ],
      },
      {
        id: 'adm-m2',
        title: 'Module 2: Storytelling Without Cliches (Personal Statement)',
        duration: 'Week 2–3',
        summary: 'Turn lived community or scientific curiosity into a distinct intellectual voice.',
        lessons: [
          '2.1 Avoiding the Trauma-List Trap: Agency & Reflection',
          '2.2 "Why Us" Supplement Research Without Generic Name-Dropping',
        ],
      },
      {
        id: 'adm-m3',
        title: 'Module 3: Quantifying Impact in Activities & Interviews',
        duration: 'Week 4',
        summary: 'Compress leadership, independent study, and community relief into 150-character clarity.',
        lessons: [
          '3.1 Action-Verb + Metric Activity List Rewrites',
          '3.2 Alumni & Scholarship Panel Interview Frameworks',
        ],
      },
    ],
    resources: [
      {
        id: 'adm-res-1',
        title: 'Common App Activity & Fee-Waiver Checklist',
        format: 'Template',
        summary: 'Ready-to-adapt MOI fee-waiver request letter and 150-char activity rubric.',
        contentMarkdown: `# Global Admissions & Fee Waiver Kit\n\n## Activity Description Formula (150 Characters Max)\n\`[Strong Action Verb] + [Specific Initiative/Scope] + [Measurable Outcome or Beneficiaries]\`\n- Example: *"Co-led monsoon relief logistics for Adenzai Youth Jirga; mobilized 14 volunteers and distributed emergency kits across 60+ rural households."*\n\n## MOI & Fee Waiver Protocol\n1. Request an official Medium of Instruction letter on school letterhead signed by Principal.\n2. Attach counselor confirmation of financial hardship inside Common App Fee Waiver section.`,
      },
    ],
    mockExamConfig: {
      enabled: true,
      examType: 'Admissions',
      defaultDurationMinutes: 20,
      targetScoreLabel: 'Admissions Readiness / 100',
    },
    feeWaiverAvailable: true,
    active: true,
    sortOrder: 4,
  },
  {
    id: 'course-research-foundations',
    title: 'Research & Scientific Writing Foundations',
    category: 'Research',
    level: 'Beginner',
    priceUsd: 35,
    originalPriceUsd: 59,
    discountLabel: 'Open-Science Pricing',
    badge: 'Pre-Med & STEM',
    duration: '5 Weeks + AI Review Simulator',
    summary:
      'Learn how independent students without wet-lab access produce rigorous literature reviews, conceptual biological models, and structured abstracts—modeled directly on Sufyan Khan’s open-science workflow.',
    deliverables: [
      'PubMed, bioRxiv & WHO EIOS literature scoping protocols',
      'AI Scientific Methodology & Literature Critique Practice Tests',
      'Downloadable IMRaD Manuscript & Evidence Matrix Template',
      'Visual Diagramming Principles for Biology & Neuroscience',
    ],
    syllabusModules: [
      {
        id: 'res-m1',
        title: 'Module 1: Formulating Answerable Questions & Evidence Matrices',
        duration: 'Week 1–2',
        summary: 'Turn broad curiosity into focused PICO questions and structured synthesis tables.',
        lessons: [
          '1.1 Boolean Literature Queries in PubMed & Google Scholar',
          '1.2 Building a Critical Appraisal Evidence Matrix',
        ],
      },
      {
        id: 'res-m2',
        title: 'Module 2: IMRaD Manuscript Craft & Citation Hygiene',
        duration: 'Week 3–4',
        summary: 'Write concise abstracts, honest limitation sections, and visual conceptual pathways.',
        lessons: [
          '2.1 Writing Crisp Structured Abstracts & Gap Statements',
          '2.2 Visual Biology Diagramming for Mechanisms & Pathways',
        ],
      },
    ],
    resources: [
      {
        id: 'res-res-1',
        title: 'Independent Literature Review IMRaD Blueprint',
        format: 'PDF Guide',
        summary: 'Step-by-step checklist from question scoping to manuscript formatting.',
        contentMarkdown: `# Independent Literature Review Blueprint\n\n## Core Sections\n1. **Title & Abstract (200–250 words)**: Context, Gap, Search Scope, Core Synthesis, Clinical/Educational Implication.\n2. **Introduction**: Narrow funnel from broad biological problem -> specific mechanism -> unresolved question.\n3. **Methods (Transparent Reproducibility)**: State databases queried, date windows, keywords, and inclusion/exclusion criteria.\n4. **Results & Synthesis Matrix**: Group papers by mechanism or outcome rather than summarizing one paper per paragraph.\n5. **Limitations & Future Direction**: Honest appraisal builds peer trust.`,
      },
    ],
    mockExamConfig: {
      enabled: true,
      examType: 'Research',
      defaultDurationMinutes: 20,
      targetScoreLabel: 'Research Rigor / 100',
    },
    feeWaiverAvailable: true,
    active: true,
    sortOrder: 5,
  },
];
