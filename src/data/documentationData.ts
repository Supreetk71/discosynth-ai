export interface LearningCard {
  id: number;
  title: string;
  definition: string;
  analogy: string;
  application: string;
  example: string;
  codeSnippet?: string;
}

export const LEARNING_CARDS: LearningCard[] = [
  {
    id: 1,
    title: 'What is synthetic data?',
    definition:
      'Synthetic data is artificially generated information produced by algorithms to mirror the schema, statistical distributions, and structural rules of real-world data without exposing genuine personal or confidential records.',
    analogy:
      'Think of crash-test dummies used by automotive engineers: they replicate human weight and proportions so safety systems can be rigorously tested without putting real people at risk.',
    application:
      'DiscoSynth AI generates 1 to 1,000 synthetic legal document records so CSE students and faculty can build, test, and audit e-discovery pipelines without violating attorney-client confidentiality.',
    example:
      'DOC-0014 | Court Filing | elena.vance@court-clerk.example | High | "motion, docket, subpoena" | 2,410 KB | Relevant.',
    codeSnippet: `doc_id = f"DOC-{idx:04d}"\nsender = fake.email()\nfile_size_kb = random.randint(50, 5000)`,
  },
  {
    id: 2,
    title: 'What is legal metadata?',
    definition:
      'Metadata is structured "data about data." In legal discovery, metadata captures who sent a document, who received it, when it was created, its category, confidentiality tier, keywords, and file size.',
    analogy:
      'Metadata is like the library catalog card attached to a book—you can sort, filter, and triage thousands of volumes by author, subject, and date before reading a single chapter.',
    application:
      'DiscoSynth AI standardizes every generated document into an exact 11-column schema so filtering, scoring, and CSV export behave predictably.',
    example:
      'Instead of parsing a 40-page scanned PDF first, reviewers filter metadata for Document_Type = "Court Filing" and Case_Related = True.',
  },
  {
    id: 3,
    title: 'Why do we need classification?',
    definition:
      'Document classification automatically separates records into actionable buckets—such as Relevant versus Not Relevant—so human teams focus review time on high-value material.',
    analogy:
      'Just as an airport baggage scanner separates cleared luggage from bags needing secondary inspection, relevance classification prioritizes legal records for review.',
    application:
      'DiscoSynth AI applies an explicit additive scoring rule (Score >= 2) to label every synthetic metadata row as Relevant or Not Relevant.',
    example:
      'A Case-Related Contract scores 0 + 2 + 1 = 3 (Relevant), whereas a non-case privileged Email scores 0 + 0 - 1 = -1 (Not Relevant).',
  },
  {
    id: 4,
    title: 'How does probability work in this project?',
    definition:
      'Probability controls how often random events occur across a generated dataset, letting each document type behave realistically rather than uniformly 50/50.',
    analogy:
      'Like weighted dice tailored to each document type: a Court Filing almost always relates to a legal case (95%), while a routine Email is less certain (65%).',
    application:
      'NumPy Bernoulli sampling draws Case_Related using exact category probabilities (0.65 to 0.95), and Email records have a 25% probability of receiving Privilege_Flag = True.',
    example:
      'Across 100 generated Court Filings, roughly 95 will have Case_Related = True; across 100 Emails, roughly 25 will have Privilege_Flag = True.',
    codeSnippet: `case_prob = CATEGORY_PROBABILITIES[doc_type]\ncase_related = bool(np.random.choice([True, False], p=[case_prob, 1 - case_prob]))\nprivilege_flag = (random.random() < 0.25) if doc_type == "Email" else False`,
  },
  {
    id: 5,
    title: 'What is a Pandas DataFrame?',
    definition:
      'A Pandas DataFrame is a two-dimensional, labeled tabular data structure in Python with named columns and typed rows—similar to a programmable spreadsheet or SQL table in memory.',
    analogy:
      'Think of an Excel worksheet that can run aggregations, filters, and CSV exports in a single line of repeatable Python code.',
    application:
      'DiscoSynth AI assembles all generated dictionaries into an n × 11 Pandas DataFrame to compute summary counts and export RFC-4180 CSV files cleanly.',
    example:
      'df["Document_Type"].value_counts() immediately tallies how many Contracts, Emails, and Filings exist in the current batch.',
    codeSnippet: `df = pd.DataFrame(records, columns=SCHEMA_COLUMNS)\ndf.to_csv("synthetic_legal_metadata.csv", index=False)`,
  },
  {
    id: 6,
    title: 'What is a confusion matrix?',
    definition:
      'A confusion matrix is a 2×2 grid comparing a classifier’s predicted labels against actual ground-truth labels, breaking outcomes into True Positives, True Negatives, False Positives, and False Negatives.',
    analogy:
      'Like a medical screening report that distinguishes correctly detected illnesses from false alarms and missed cases—not just a single overall grade.',
    application:
      'In the supplied historical evaluation (200 test records), the confusion matrix [[169, 0], [0, 31]] shows 169 Relevant and 31 Not Relevant records predicted with zero errors.',
    example:
      'Row 1 [169, 0] means 169 True Positives and 0 False Negatives; Row 2 [0, 31] means 0 False Positives and 31 True Negatives.',
  },
  {
    id: 7,
    title: 'What is model accuracy?',
    definition:
      'Accuracy measures the fraction of all test predictions that matched the ground-truth label: (TP + TN) / Total.',
    analogy:
      'If you answer 18 out of 20 exam questions correctly, your accuracy is 90%. However, if 19 questions had the same answer, guessing one choice could still look high.',
    application:
      'DiscoSynth AI’s supplied historical report records 200 / 200 = 100% accuracy, which we always evaluate alongside class support (169 vs 31) and target-leakage analysis.',
    example: '(169 + 31) / (169 + 0 + 0 + 31) = 200 / 200 = 100%.',
  },
  {
    id: 8,
    title: 'What is target leakage?',
    definition:
      'Target leakage occurs when input features given to a machine-learning model directly contain or deterministically compute the target label, creating artificially inflated evaluation metrics.',
    analogy:
      'Imagine grading a student on a math test where the answer key formula is accidentally printed beside every question—a 100% score proves they read the key, not that they mastered the subject.',
    application:
      'Because DiscoSynth’s Classification label is generated by a deterministic formula over Document_Type, Case_Related, and Privilege_Flag, an ML model trained on those exact columns simply mirrors the rule and achieves 100%.',
    example:
      'In real litigation, Case_Related is NOT known ahead of time—it is precisely what lawyers are trying to discover.',
  },
  {
    id: 9,
    title: 'Why is OCR useful?',
    definition:
      'Optical Character Recognition (OCR) converts scanned document images and non-searchable PDFs into machine-readable text that software can index and analyze.',
    analogy:
      'OCR acts like a high-speed typist who reads photocopied paper contracts and turns them into searchable digital text.',
    application:
      'OCR is explicitly documented in DiscoSynth AI as a Future Enhancement—it is NOT implemented in the current metadata-only prototype, which avoids fabricating non-existent ingestion claims.',
    example:
      'A future production pipeline would run OCR on scanned exhibits before extracting sender names, dates, and body text.',
  },
  {
    id: 10,
    title: 'What are the limitations of rule-based classification?',
    definition:
      'Rule-based systems follow rigid, manually programmed conditions. They are transparent and predictable, but cannot interpret natural language nuance, sarcasm, context, or novel edge cases.',
    analogy:
      'A rule engine is like a strict checklist: it never makes an arithmetic mistake, but it cannot read between the lines of a complex contract clause.',
    application:
      'DiscoSynth AI’s rule engine excels as an auditable academic baseline, while Chapters 13 and 16 explain why real legal discovery pairs metadata rules with full-text NLP and human lawyer review.',
    example:
      'An Email with Case_Related=False that actually contains a critical admission in its body text would be scored 0 (Not Relevant) by metadata rules alone.',
  },
];

export interface PresentationSlide {
  number: number;
  title: string;
  subtitle: string;
  bullets: string[];
  highlightMetric?: { label: string; value: string; note: string };
  speakerNotes: string;
}

export const PRESENTATION_SLIDES: PresentationSlide[] = [
  {
    number: 1,
    title: 'DiscoSynth AI',
    subtitle: 'Synthetic Legal Metadata Generation and Document Relevance Classification',
    bullets: [
      'SRM University-AP · School of Engineering and Sciences · Department of CSE',
      'Academic Year: 2026–2027 · Project Guide: Rithvik Konakala',
      'Team: S. Varshitha (AP24110010252), A. Keerthana (AP24110011113), K. Supreet (AP24110011933), Ch. Varshini (AP24110010076)',
    ],
    highlightMetric: {
      label: 'Project Deliverable',
      value: 'Platform + 16-Chapter Interactive Report',
      note: 'Working synthetic engine, deterministic classifier, analytics & full academic documentation',
    },
    speakerNotes:
      'Good morning faculty members. Today we present DiscoSynth AI—a complete academic platform and interactive technical portal demonstrating synthetic legal metadata generation, deterministic relevance classification, live dataset analytics, and critical machine-learning evaluation.',
  },
  {
    number: 2,
    title: 'Problem Statement',
    subtitle: 'Why legal document discovery requires structured metadata experimentation',
    bullets: [
      'Modern litigation produces thousands of heterogeneous records (contracts, emails, court filings, financial ledgers, notices, and evidence).',
      'Manual document triage is slow, error-prone, and difficult to audit consistently.',
      'Real legal datasets cannot be freely used in academic classrooms due to confidentiality, privacy laws, and attorney-client privilege.',
      'Students and researchers lack a reproducible, schema-strict sandbox to study metadata pipelines and relevance classification safely.',
    ],
    speakerNotes:
      'Highlight the dual challenge: first, unstructured legal corpora overwhelm manual review; second, confidentiality prevents students from experimenting on real legal files. Our problem statement addresses both by building a structured, privacy-safe synthetic metadata pipeline.',
  },
  {
    number: 3,
    title: 'Motivation',
    subtitle: 'Bridging legal-tech domain workflows with transparent computer science engineering',
    bullets: [
      'Enable zero-risk academic experimentation using realistic probabilistic metadata instead of real PII.',
      'Demystify relevance classification through an auditable additive rule engine before introducing black-box ML.',
      'Teach critical scientific rigor by openly analyzing why rule-generated labels yield 100% ML accuracy (target leakage).',
    ],
    speakerNotes:
      'Explain why we prioritized transparency over buzzwords. Rather than hiding logic behind a black box, DiscoSynth AI lets reviewers trace every single probability draw and scoring rule.',
  },
  {
    number: 4,
    title: 'Aim and Objectives',
    subtitle: 'Clear, measurable engineering targets for the academic prototype',
    bullets: [
      'Generate 1 to 1,000 reproducible synthetic legal metadata records across 6 categories and 11 strict columns.',
      'Enforce domain-realistic sampling: category-specific Case_Related probabilities (0.65–0.95) and email-only 25% Privilege_Flag.',
      'Implement an exact deterministic rule-based relevance classifier with threshold >= 2.',
      'Provide live dynamically calculated analytics, RFC-4180 CSV/JSON export, and complete interactive documentation.',
    ],
    speakerNotes:
      'Walk through each objective and point out that every single one is verifiable live inside the Workspace, Generator, and Classifier tabs during this review.',
  },
  {
    number: 5,
    title: 'Existing System & Background',
    subtitle: 'Limitations of manual document sorting and ad-hoc workflows',
    bullets: [
      'Manual review relies on human scanning of folders, spreadsheets, and email chains—inconsistent and expensive.',
      'Ad-hoc keyword search misses structured relationships like privilege status and document type priority.',
      'Proprietary enterprise e-discovery suites are closed-source and inaccessible for undergraduate algorithmic study.',
    ],
    speakerNotes:
      'Contrast manual folder sorting with structured metadata indexing. Emphasize that metadata allows rapid filtering by category, date, confidentiality, and relevance score.',
  },
  {
    number: 6,
    title: 'Proposed System & Scope Boundary',
    subtitle: 'Honest separation between implemented functionality and future scope',
    bullets: [
      'Implemented: Validated synthetic generator (1–1,000 rows), 11-column schema, deterministic scoring engine, live analytics, CSV/JSON export, deployable Flask source.',
      'Explicitly NOT claimed as implemented: OCR scanning, real PDF/DOCX text extraction, production legal advice, or deployed enterprise auth.',
      'Strict academic integrity: Historical ML evaluation metrics are isolated from live generated batches.',
    ],
    speakerNotes:
      'Faculty appreciate honesty about scope. Explicitly state what IS built and working right now, and clearly distinguish future enhancements like OCR and real PDF parsing.',
  },
  {
    number: 7,
    title: 'System Architecture',
    subtitle: '10-stage deterministic data pipeline + separate downstream ML workflow',
    bullets: [
      'Stages 01–03: User Input → Input Validation (1–1,000) → Document Category Selection.',
      'Stages 04–05: Synthetic Metadata Generation (Faker/Random) → Case_Related & Privilege Flag sampling (NumPy).',
      'Stages 06–07: Relevance Score Calculation (+2/+1/-1) → Binary Classification (Score >= 2).',
      'Stages 08–10: Pandas DataFrame → Live Dataset Summary → CSV Export → Separate Offline ML Evaluation.',
    ],
    speakerNotes:
      'Trace the pipeline left-to-right or top-to-bottom. Mention that the Documentation Centre includes an interactive version of this architecture diagram where clicking any node displays its inputs and outputs.',
  },
  {
    number: 8,
    title: 'Synthetic Dataset Design & Generation',
    subtitle: '6 legal categories, exact probabilities, and 11 structured fields',
    bullets: [
      'Categories & Case Probabilities: Court Filing (0.95), Evidence (0.95), Legal Notice (0.90), Contract (0.85), Financial Record (0.75), Email (0.65).',
      '11 Schema Fields: Document_ID, Document_Type, Sender, Recipient, Date (3-year window), Confidentiality (Low/Med/High), Keywords (3 unique), File_Size_KB (50–5,000), Case_Related, Privilege_Flag, Classification.',
      'Privilege Constraint: Only Email documents can be flagged privileged (25% probability); all other types strictly False.',
    ],
    highlightMetric: {
      label: 'Schema Specification',
      value: '11 Columns · 1–1,000 Rows',
      note: 'Reproducible with optional numeric seed',
    },
    speakerNotes:
      'Point out the domain constraints: three unique category-relevant keywords per record, 50–5,000 KB size bounds, and the strict Email-only privilege rule.',
  },
  {
    number: 9,
    title: 'Deterministic Classification Algorithm',
    subtitle: 'Transparent additive rule-based scoring mechanism (Non-ML)',
    bullets: [
      'Initial Score = 0. Threshold: Score >= 2 → Relevant; Score < 2 → Not Relevant.',
      'Weights: Case_Related = True (+2) | Court Filing, Evidence, Legal Notice (+2) | Contract, Financial Record (+1) | Email (+0) | Privilege_Flag = True (-1).',
      'Example A (Contract, Case=True, Priv=False): 0 + 2 + 1 = 3 → Relevant.',
      'Example B (Email, Case=False, Priv=True): 0 + 0 - 1 = -1 → Not Relevant.',
      'Example C (Financial Record, Case=False, Priv=False): 0 + 1 = 1 → Not Relevant.',
    ],
    speakerNotes:
      'Emphasize that this is a deterministic rule-based scoring engine, NOT a trained neural network. Walk through Examples A, B, and C to verify the arithmetic.',
  },
  {
    number: 10,
    title: 'Technology Stack',
    subtitle: 'Python data engineering ecosystem paired with an interactive React/TypeScript portal',
    bullets: [
      'Data Engine: Python 3, Pandas (DataFrames & CSV), NumPy (probability sampling), Faker & Random (synthetic attributes).',
      'ML & Backend Packages: Scikit-learn & Joblib (downstream evaluation/persistence), Flask, Flask-CORS & Gunicorn (deployable API in /backend).',
      'Interactive Web Layer: React, TypeScript, Tailwind CSS, Recharts (live charts), Lucide Icons, Express API + optional Gemini commentary.',
    ],
    speakerNotes:
      'Explain clearly how the browser app connects to a clean REST API layer while also bundling the complete deployable Python/Flask backend source code in /backend/ and pytest suites in /tests/.',
  },
  {
    number: 11,
    title: 'Historical Model Evaluation Results',
    subtitle: 'Supplied 800/200 offline evaluation & critical scientific discussion',
    bullets: [
      'Supplied Experiment Dataset: 1,000 total records split into 800 Training and 200 Testing.',
      'Reported Metrics: Accuracy = 100%, Precision = 1.00, Recall = 1.00, F1 = 1.00.',
      'Confusion Matrix: [[169, 0], [0, 31]] (169 Relevant support, 31 Not Relevant support).',
      'Critical Caveat: 100% reflects learning noise-free rule-generated labels (target leakage), not real-world legal reasoning.',
    ],
    highlightMetric: {
      label: 'Supplied Confusion Matrix',
      value: '[[169, 0], [0, 31]]',
      note: '100% test accuracy on rule-labeled synthetic data — interpret cautiously',
    },
    speakerNotes:
      'This slide shows maturity as engineers. Do not brag blindly about 100% accuracy—explain to faculty WHY it hits 100% (deterministic labels + feature-to-target leakage) and why real legal NLP would be far harder.',
  },
  {
    number: 12,
    title: 'Limitations, Security & Ethics',
    subtitle: 'Responsible boundaries of a synthetic academic prototype',
    bullets: [
      'Synthetic Only: Randomly generated Privilege_Flag is never a genuine legal privilege determination.',
      'No Content Parsing: Rules examine metadata only; full document text, attachments, and context are not analyzed.',
      'False Negatives vs False Positives: In real litigation, missing a Relevant record (FN) risks court sanctions, while leaking a privileged record risks waiving privilege.',
      'Human-in-the-Loop Requirement: Qualified legal professionals must always verify automated triage.',
    ],
    speakerNotes:
      'Address legal ethics directly. Reiterate that DiscoSynth AI protects privacy by using synthetic records and explicitly warns users against mistaking synthetic flags for legal advice.',
  },
  {
    number: 13,
    title: 'Future Enhancements',
    subtitle: 'Roadmap from academic prototype to production legal-tech system',
    bullets: [
      'Ingestion & Parsing: Real PDF/DOCX document ingestion, OCR for scanned exhibits, and automatic metadata extraction.',
      'NLP & Human Ground Truth: Full-text transformer classification trained on attorney-reviewed datasets without rule leakage.',
      'Enterprise Platform: Persistent PostgreSQL/MongoDB storage, Role-Based Access Control (RBAC), model versioning, and immutable audit trails.',
    ],
    speakerNotes:
      'Frame future scope logically: ingesting real documents (OCR/PDF), replacing synthetic labels with human-annotated NLP training sets, and adding enterprise security controls.',
  },
  {
    number: 14,
    title: 'Conclusion & Live Demonstration',
    subtitle: 'Summary of actual project achievements',
    bullets: [
      'Delivered a working, validated synthetic legal metadata generator (1–1,000 records, 11 schema columns, reproducible seeds).',
      'Built an interactive deterministic relevance scoring engine with real-time rule explanations and live testing verification.',
      'Unified application execution with a complete 16-chapter technical documentation centre and learning portal.',
      'Thank you — ready for live demonstration and faculty viva questions.',
    ],
    speakerNotes:
      'Conclude crisply by summarizing verified deliverables and invite faculty to explore the Generator, Classifier, or Documentation live—or switch to the Viva Preparation tab for Q&A practice.',
  },
];

export interface VivaQuestion {
  category:
    | 'Basic'
    | 'Technical'
    | 'Python'
    | 'Machine Learning'
    | 'Architecture'
    | 'Limitations & Future Scope';
  question: string;
  answer: string;
}

export const VIVA_QUESTIONS: VivaQuestion[] = [
  {
    category: 'Basic',
    question: 'What is DiscoSynth AI and what problem does it solve?',
    answer:
      'DiscoSynth AI is an academic legal-tech prototype that generates structured synthetic legal metadata (1–1,000 records across 11 fields), classifies document relevance using transparent deterministic rules, and visualizes live dataset statistics—enabling safe experimentation without exposing confidential legal records.',
  },
  {
    category: 'Basic',
    question: 'Why did you use synthetic data instead of real court or corporate legal documents?',
    answer:
      'Real legal documents contain Personally Identifiable Information (PII), trade secrets, and attorney-client privileged communications protected by law. Synthetic data preserves the exact metadata schema and statistical behavior needed for software engineering and analytics while maintaining 100% privacy.',
  },
  {
    category: 'Technical',
    question: 'Explain the exact rule-based scoring formula and classification threshold.',
    answer:
      'Every record starts with score = 0. Add +2 if Case_Related is True; add +2 for Court Filing, Evidence, or Legal Notice; add +1 for Contract or Financial Record; add +0 for Email; subtract -1 if Privilege_Flag is True. If final score >= 2, Classification is Relevant; otherwise Not Relevant.',
  },
  {
    category: 'Technical',
    question: 'Why is Privilege_Flag restricted exclusively to Email documents?',
    answer:
      'In the project specification, synthetic attorney-client privilege sampling (25% probability) is modeled on electronic correspondence (Email) to simulate privileged counsel threads, whereas Court Filings, Contracts, Financial Records, Legal Notices, and Evidence are fixed to Privilege_Flag = False.',
  },
  {
    category: 'Technical',
    question: 'How does the system validate user inputs before generation?',
    answer:
      'The validator strictly checks that the requested record count is a whole integer satisfying 1 <= count <= 1,000. Boundary violations such as 0, negative numbers, decimals, or 1,001 are rejected immediately with a descriptive 400 error message.',
  },
  {
    category: 'Python',
    question: 'What specific roles do Pandas, NumPy, Random, and Faker play in the Python backend?',
    answer:
      'Pandas builds the 11-column DataFrame, computes summary counts/means, and exports RFC-4180 CSV files; NumPy performs probability-weighted Bernoulli sampling for Case_Related; Python’s random module chooses categories, confidentiality, file sizes (50–5,000 KB), privilege probabilities, and 3 unique keywords via random.sample; Faker generates realistic synthetic emails and 3-year date ranges.',
  },
  {
    category: 'Python',
    question: 'How do you guarantee reproducible synthetic datasets across runs?',
    answer:
      'By accepting an optional integer random seed and seeding all RNG engines identically (random.seed, np.random.seed, Faker.seed in Python; Mulberry32 deterministic PRNG in the live Express API). Supplying the same count and seed reproduces identical categories, keywords, flags, and scores.',
  },
  {
    category: 'Machine Learning',
    question: 'Is your Relevance Classifier an AI/ML model?',
    answer:
      'No—and we explicitly avoid falsely calling it one. The live classifier is a deterministic rule-based scoring engine. A separate offline ML evaluation experiment was supplied historically (800 train / 200 test), which is kept strictly separate from the live deterministic engine.',
  },
  {
    category: 'Machine Learning',
    question: 'Why did the supplied historical ML evaluation achieve 100% accuracy ([[169, 0], [0, 31]]), and why should we interpret it cautiously?',
    answer:
      'Because the Classification column in the synthetic CSV was generated by a noise-free deterministic formula directly from Document_Type, Case_Related, and Privilege_Flag. When a supervised model receives those exact columns as features, it learns the rule boundary with zero noise—a classic case of rule-generated label mirroring and target leakage. It proves pipeline consistency, NOT real-world legal understanding.',
  },
  {
    category: 'Architecture',
    question: 'Walk us through the 10-stage data flow architecture.',
    answer:
      'User Input → Input Validation (1–1,000) → Document Category Selection → Synthetic Metadata Generation → Case_Related & Privilege Flag Generation → Relevance Score Calculation → Binary Classification (>= 2) → Pandas DataFrame → Live Dataset Summary → CSV Export. The historical ML evaluation runs as a separate downstream consumer of the exported CSV.',
  },
  {
    category: 'Architecture',
    question: 'Why are both an Express API server and a Python/Flask backend included?',
    answer:
      'The live Node/Express server hosts the interactive web runtime reliably inside the current container environment with identical mathematical rules and live test execution, while the complete Python/Pandas/NumPy/Faker/Flask backend and pytest test suite are provided in /backend and /tests as a standalone deployable component.',
  },
  {
    category: 'Limitations & Future Scope',
    question: 'What is NOT implemented in this prototype, and what would be needed for real legal deployment?',
    answer:
      'OCR scanning, real PDF/DOCX ingestion, text-based NLP extraction, authentication/RBAC, and persistent enterprise databases are not implemented in this prototype. Real legal deployment would require OCR + full-text NLP trained on lawyer-annotated corpora, strict audit trails, and mandatory human attorney verification.',
  },
  {
    category: 'Limitations & Future Scope',
    question: 'What are the ethical risks of False Negatives and False Positives in legal discovery?',
    answer:
      'A False Negative (marking a genuinely Relevant document as Not Relevant) risks withholding critical evidence and facing court sanctions. A False Positive wastes legal review budget—or worse, if a truly privileged document is misclassified and produced to opposing counsel, it can inadvertently waive attorney-client privilege.',
  },
];

export const OFFICIAL_REFERENCES = [
  {
    title: 'Python 3 Official Documentation',
    url: 'https://docs.python.org/3/',
    description: 'Core programming language reference, standard library, and random sampling modules.',
  },
  {
    title: 'Pandas Documentation',
    url: 'https://pandas.pydata.org/docs/',
    description: 'DataFrame API, tabular indexing, aggregation summaries, and RFC-4180 CSV export.',
  },
  {
    title: 'NumPy Documentation',
    url: 'https://numpy.org/doc/',
    description: 'Probability-weighted random sampling (numpy.random.choice) and numerical arrays.',
  },
  {
    title: 'Faker Documentation',
    url: 'https://faker.readthedocs.io/',
    description: 'Privacy-safe synthetic email addresses, date ranges, and realistic mock attributes.',
  },
  {
    title: 'Scikit-learn User Guide',
    url: 'https://scikit-learn.org/stable/user_guide.html',
    description: 'Train-test splitting, classification reports, precision/recall/F1, and confusion matrices.',
  },
  {
    title: 'Flask Documentation',
    url: 'https://flask.palletsprojects.com/',
    description: 'Lightweight Python WSGI web application framework for REST API backend services.',
  },
  {
    title: 'Gunicorn Documentation',
    url: 'https://docs.gunicorn.org/',
    description: 'Production Python WSGI HTTP server for deploying Flask backend applications.',
  },
];
