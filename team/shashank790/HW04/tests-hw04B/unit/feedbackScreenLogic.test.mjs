import test from 'node:test';
import assert from 'node:assert/strict';

import { loadNamedFunctions } from '../lib/loadNamedFunctions.mjs';

const {
  parseJobs,
  buildJobQuery,
  toStringArray,
  getSuggestionText,
  getRewriteSuggestion,
} = loadNamedFunctions(
  '/Users/shashank/Desktop/184/hw4b/team09-SkillScan/resume/app/feedback.tsx',
  ['parseJobs', 'buildJobQuery', 'toStringArray', 'getSuggestionText', 'getRewriteSuggestion'],
);

test('parseJobs returns recommendations from valid JSON', () => {
  const jobs = parseJobs('[{"id":"1","title":"Engineer","company":"SkillScan","location":"LA","applyUrl":"https://example.com","source":"adzuna"}]');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, 'Engineer');
});

test('parseJobs safely handles invalid JSON', () => {
  assert.equal(Array.from(parseJobs('{not-json')).length, 0);
  assert.equal(Array.from(parseJobs(undefined)).length, 0);
});

test('buildJobQuery falls back when feedback is empty', () => {
  assert.equal(buildJobQuery({}), 'professional roles');
});

test('buildJobQuery combines overall, strengths, and improvements', () => {
  const query = buildJobQuery({
    overall: 'Strong technical resume',
    strengths: ['Python experience'],
    improvements: ['Add leadership metrics'],
  });

  assert.equal(query, 'Strong technical resume Python experience Add leadership metrics');
});

test('toStringArray filters non-string values', () => {
  assert.deepEqual(Array.from(toStringArray(['a', 2, 'b', null])), ['a', 'b']);
  assert.equal(Array.from(toStringArray('not-an-array')).length, 0);
});

test('getSuggestionText prefers improvements over suggestions', () => {
  assert.deepEqual(
    getSuggestionText({
      improvements: ['Add impact metrics'],
      suggestions: ['Shorten summary'],
    }),
    ['Add impact metrics'],
  );
});

test('getSuggestionText falls back to suggestions when improvements are missing', () => {
  assert.deepEqual(
    getSuggestionText({
      suggestions: ['Shorten summary', 42],
    }),
    ['Shorten summary'],
  );
});

test('getRewriteSuggestion supports all existing response shapes', () => {
  assert.equal(
    getRewriteSuggestion({ rewrite_example: 'Improved rewrite' }),
    'Improved rewrite',
  );
  assert.equal(
    getRewriteSuggestion({ rewritten_bullet: 'String rewrite' }),
    'String rewrite',
  );
  assert.equal(
    getRewriteSuggestion({ rewritten_bullet: { improved: 'Object rewrite' } }),
    'Object rewrite',
  );
  assert.equal(getRewriteSuggestion({}), null);
});
