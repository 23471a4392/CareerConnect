import { describe, expect, it } from 'vitest';
import { extractSkillsFromText } from '../utils/skillExtractor';

describe('extractSkillsFromText', () => {
  it('returns an empty list for blank text', () => {
    expect(extractSkillsFromText('   ')).toEqual([]);
  });

  it('detects languages, frameworks, and symbol skills from bio prose', () => {
    const bio =
      'Full-stack developer building React.js and Node.js apps with TypeScript, PostgreSQL, C++, Docker, and Power BI dashboards.';
    const detected = extractSkillsFromText(bio);
    expect(detected).toContain('React');
    expect(detected).toContain('Node.js');
    expect(detected).toContain('TypeScript');
    expect(detected).toContain('PostgreSQL');
    expect(detected).toContain('C++');
    expect(detected).toContain('Docker');
    expect(detected).toContain('Power BI');
  });

  it('does not falsely match Java inside JavaScript or duplicate already held skills', () => {
    const detected = extractSkillsFromText(
      'Strong JavaScript, React, SQL, and REST APIs experience.',
      ['react', 'SQL'],
    );
    expect(detected).toContain('JavaScript');
    expect(detected).toContain('REST API');
    expect(detected).not.toContain('Java');
    expect(detected).not.toContain('React');
    expect(detected).not.toContain('SQL');
  });

  it('resolves common aliases without duplicates', () => {
    const detected = extractSkillsFromText(
      'Hands-on k8s, postgres, sklearn, genai, and GA4 analytics experience with NextJS.',
    );
    expect(detected).toContain('Kubernetes');
    expect(detected).toContain('PostgreSQL');
    expect(detected).toContain('Scikit-learn');
    expect(detected).toContain('Generative AI');
    expect(detected).toContain('Google Analytics');
    expect(detected).toContain('Next.js');
    expect(new Set(detected).size).toBe(detected.length);
  });

  it('does not match Go inside ordinary English words', () => {
    const detected = extractSkillsFromText('A good goal is going to grow every category.');
    expect(detected).not.toContain('Go');
    expect(detected).not.toContain('C++');
  });
});
