import test from 'node:test';
import assert from 'node:assert/strict';

import { buildPriorityActions } from '../.compiled/resume/utils/feedback.js';
import {
  clearPendingUploadFile,
  getPendingUploadFile,
  setPendingUploadFile,
  setSourceUploadFile,
  getSourceUploadFile,
} from '../.compiled/resume/utils/pendingUpload.js';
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

test('happy path scenario: uploaded resume yields actionable feedback and recommendations', () => {
  const uploadedFile = { name: 'resume.pdf', uri: 'blob:resume-1' };
  setPendingUploadFile(uploadedFile);
  setSourceUploadFile(uploadedFile);

  const feedback = {
    overall: 'Promising candidate for junior SWE roles',
    strengths: ['Relevant internship experience'],
    weaknesses: ['Missing measurable impact'],
    improvements: ['Quantify results with numbers'],
    rewritten_bullet: { improved: 'Improved quantified bullet' },
  };

  const recommendations = parseJobs(
    JSON.stringify([
      {
        id: 'rec-1',
        title: 'Junior Software Engineer',
        company: 'SkillScan',
        location: 'Remote',
        applyUrl: 'https://example.com/rec-1',
        source: 'adzuna',
      },
    ]),
  );

  const actions = buildPriorityActions(feedback.weaknesses, feedback.improvements);

  assert.equal(getPendingUploadFile(), uploadedFile);
  assert.equal(getSourceUploadFile(), uploadedFile);
  assert.equal(actions.length, 2);
  assert.equal(getRewriteSuggestion(feedback), 'Improved quantified bullet');
  assert.deepEqual(getSuggestionText(feedback), ['Quantify results with numbers']);
  assert.match(buildJobQuery(feedback), /junior SWE roles/i);
  assert.equal(recommendations[0].title, 'Junior Software Engineer');

  clearPendingUploadFile();
});

test('failure scenario: invalid recommendation payload does not break feedback processing', () => {
  const feedback = {
    weaknesses: ['Summary is vague'],
    improvements: ['Clarify target role'],
  };

  const actions = buildPriorityActions(feedback.weaknesses, feedback.improvements);

  assert.equal(Array.from(parseJobs('not-json')).length, 0);
  assert.equal(actions.length, 2);
  assert.deepEqual(getSuggestionText(feedback), ['Clarify target role']);
  assert.equal(getRewriteSuggestion(feedback), null);
});
