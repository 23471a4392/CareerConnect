import { beforeEach, describe, expect, it } from 'vitest';
import { clearMemoryStorageForTests } from '../data/storage';
import { addSearchHistory, clearSearchHistory, getSearchHistory } from '../utils/searchHistory';

describe('search history utility', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    clearSearchHistory();
  });

  it('deduplicates case-insensitively, caps length at 6, and clears cleanly', () => {
    expect(addSearchHistory('a')).toEqual([]);
    addSearchHistory('React');
    addSearchHistory('Python');
    addSearchHistory('react');
    expect(getSearchHistory()).toEqual(['react', 'Python']);

    for (const term of ['SQL', 'Docker', 'ML', 'Finance', 'Remote']) {
      addSearchHistory(term);
    }
    expect(getSearchHistory()).toHaveLength(6);
    expect(getSearchHistory()[0]).toBe('Remote');

    clearSearchHistory();
    expect(getSearchHistory()).toEqual([]);
  });
});
