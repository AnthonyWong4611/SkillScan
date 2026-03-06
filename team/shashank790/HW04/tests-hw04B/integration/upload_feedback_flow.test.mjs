import test from 'node:test';
import assert from 'node:assert/strict';

import { buildPriorityActions } from '../.compiled/resume/utils/feedback.js';
import { loadNamedFunctions } from '../lib/loadNamedFunctions.mjs';

const {
  parseJobs,
  buildJobQuery,
  getSuggestionText,
  getRewriteSuggestion,
} = loadNamedFunctions(
  '/Users/shashank/Desktop/184/hw4b/team09-SkillScan/resume/app/feedback.tsx',
  ['parseJobs', 'buildJobQuery', 'getSuggestionText', 'getRewriteSuggestion'],
);

test('upload result can be transformed into actionable feedback content', () => {
  const feedbackPayload = {
    overall: 'Strong software engineering resume',
    strengths: ['Clear technical experience'],
    weaknesses: ['Bullets do not quantify impact'],
    improvements: ['Add metrics to each internship bullet'],
    rewrite_example: 'Improved bullet with quantified outcome',
  };

  const actions = buildPriorityActions(
    feedbackPayload.weaknesses,
    feedbackPayload.improvements,
  );

  assert.equal(actions.length, 2);
  assert.equal(actions[0].description, 'Bullets do not quantify impact');
  assert.deepEqual(
    getSuggestionText(feedbackPayload),
    ['Add metrics to each internship bullet'],
  );
  assert.equal(
    getRewriteSuggestion(feedbackPayload),
    'Improved bullet with quantified outcome',
  );
  assert.match(buildJobQuery(feedbackPayload), /Strong software engineering resume/);
});

test('feedback screen job payload parsing accepts backend recommendation arrays', () => {
  const recommendations = parseJobs(
    JSON.stringify([
      {
        id: 'job-1',
        title: 'Frontend Engineer',
        company: 'Acme',
        location: 'Remote',
        applyUrl: 'https://example.com/job-1',
        source: 'adzuna',
      },
    ]),
  );

  assert.equal(recommendations.length, 1);
  assert.equal(recommendations[0].applyUrl, 'https://example.com/job-1');
});
