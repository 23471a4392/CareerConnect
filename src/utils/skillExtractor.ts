interface SkillEntry {
  label: string;
  patterns: RegExp[];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function boundaryPattern(phrase: string): RegExp {
  const escaped = escapeRegex(phrase);
  return new RegExp(`(?<![a-zA-Z0-9+#.])${escaped}(?![a-zA-Z0-9+#])`, 'i');
}

function skillEntry(label: string, aliases: string[] = []): SkillEntry {
  return {
    label,
    patterns: [label, ...aliases].map(boundaryPattern),
  };
}

export const SKILL_CATALOG: SkillEntry[] = [
  // Programming Languages
  skillEntry('JavaScript', ['js', 'ecmascript']),
  skillEntry('TypeScript'),
  skillEntry('Python'),
  skillEntry('Java'),
  skillEntry('C++', ['cpp']),
  skillEntry('C#', ['csharp']),
  skillEntry('Go', ['golang']),
  skillEntry('Rust'),
  skillEntry('PHP'),
  skillEntry('Ruby'),
  skillEntry('Kotlin'),
  skillEntry('Swift'),
  skillEntry('SQL'),
  skillEntry('PL/SQL'),
  skillEntry('HTML', ['html5']),
  skillEntry('CSS', ['css3']),

  // Frontend & Web
  skillEntry('React', ['react.js', 'reactjs']),
  skillEntry('Next.js', ['nextjs']),
  skillEntry('Angular'),
  skillEntry('Vue.js', ['vuejs', 'vue']),
  skillEntry('Tailwind CSS', ['tailwind', 'tailwindcss']),
  skillEntry('Bootstrap'),
  skillEntry('Redux'),
  skillEntry('Webpack'),
  skillEntry('Vite'),
  skillEntry('Responsive Design'),
  skillEntry('UI/UX', ['ui ux', 'ux design', 'ui design']),
  skillEntry('Figma'),

  // Backend & Databases
  skillEntry('Node.js', ['nodejs']),
  skillEntry('Express.js', ['expressjs', 'express']),
  skillEntry('Django'),
  skillEntry('Flask'),
  skillEntry('FastAPI'),
  skillEntry('Spring Boot', ['springboot']),
  skillEntry('.NET', ['dotnet', 'asp.net']),
  skillEntry('REST API', ['rest apis', 'restful', 'restful api']),
  skillEntry('GraphQL'),
  skillEntry('Microservices'),
  skillEntry('PostgreSQL', ['postgres']),
  skillEntry('MySQL'),
  skillEntry('MongoDB', ['mongo']),
  skillEntry('Redis'),
  skillEntry('Firebase'),
  skillEntry('Supabase'),

  // Data, AI & ML
  skillEntry('Data Analysis', ['data analytics']),
  skillEntry('Pandas'),
  skillEntry('NumPy'),
  skillEntry('Scikit-learn', ['sklearn']),
  skillEntry('TensorFlow'),
  skillEntry('PyTorch'),
  skillEntry('Machine Learning'),
  skillEntry('Deep Learning'),
  skillEntry('NLP', ['natural language processing']),
  skillEntry('Computer Vision'),
  skillEntry('Generative AI', ['genai', 'llm', 'llms']),
  skillEntry('MLOps'),
  skillEntry('Power BI', ['powerbi']),
  skillEntry('Tableau'),
  skillEntry('Excel', ['ms excel', 'microsoft excel']),
  skillEntry('Statistics', ['statistical modeling']),

  // Cloud, DevOps & Testing
  skillEntry('AWS', ['amazon web services']),
  skillEntry('Azure', ['microsoft azure']),
  skillEntry('GCP', ['google cloud', 'google cloud platform']),
  skillEntry('Docker'),
  skillEntry('Kubernetes', ['k8s']),
  skillEntry('Git', ['github', 'gitlab']),
  skillEntry('CI/CD', ['github actions', 'jenkins']),
  skillEntry('Linux'),
  skillEntry('Terraform'),
  skillEntry('Vitest'),
  skillEntry('Jest'),
  skillEntry('Playwright'),
  skillEntry('Cypress'),
  skillEntry('Selenium'),

  // Business, Marketing, HR, Finance & Support
  skillEntry('SEO', ['search engine optimization']),
  skillEntry('SEM', ['google ads', 'ppc']),
  skillEntry('Content Marketing'),
  skillEntry('Social Media Marketing'),
  skillEntry('Google Analytics', ['ga4']),
  skillEntry('CRM', ['salesforce', 'hubspot']),
  skillEntry('Financial Modeling'),
  skillEntry('Accounting', ['tally', 'gaap']),
  skillEntry('Recruitment', ['talent acquisition']),
  skillEntry('HR Operations', ['hris']),
  skillEntry('Agile', ['scrum']),
  skillEntry('Jira'),
  skillEntry('Communication'),
  skillEntry('Project Management'),
  skillEntry('Customer Support', ['zendesk', 'freshdesk']),
];

/**
 * Extracts matching catalog skills from free-form text (bio, headline, or pasted summary),
 * deduplicated and excluding any skills the candidate already has.
 */
export function extractSkillsFromText(
  text: string,
  existingSkills: string[] = [],
): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];

  const held = new Set(existingSkills.map((s) => s.trim().toLowerCase()));
  const found: string[] = [];

  for (const entry of SKILL_CATALOG) {
    if (held.has(entry.label.toLowerCase())) continue;
    if (entry.patterns.some((pattern) => pattern.test(cleaned))) {
      found.push(entry.label);
      held.add(entry.label.toLowerCase());
    }
  }

  return found;
}
