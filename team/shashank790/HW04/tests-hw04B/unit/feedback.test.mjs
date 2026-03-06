import test from 'node:test';
import assert from 'node:assert/strict';

import { buildPriorityActions, toTitle } from '../.compiled/resume/utils/feedback.js';

test('toTitle trims whitespace and limits the word count', () => {
  assert.equal(
    toTitle('  Improve formatting for readability and clarity across sections  ', 4),
    'Improve formatting for readability',
  );
});

test('toTitle truncates overly long titles with an ellipsis', () => {
  const title = toTitle(
    'This description is intentionally long enough to exceed forty five characters quickly',
    12,
  );

  assert.equal(title, 'This description is intentionally long eno…');
  assert.ok(title.length <= 43);
  assert.ok(title.endsWith('…'));
});

test('buildPriorityActions prioritizes weaknesses before improvements', () => {
  const actions = buildPriorityActions(
    ['Weakness one needs attention', 'Weakness two needs more detail'],
    ['Improve summary statement', 'Add metrics to experience bullets'],
  );

  assert.deepEqual(
    actions.map((action) => action.id),
    ['w-0', 'w-1', 'i-2', 'i-3'],
  );
  assert.deepEqual(
    actions.map((action) => action.iconType),
    ['warning', 'warning', 'create', 'warning'],
  );
  assert.deepEqual(
    actions.map((action) => action.colorClass),
    ['red', 'amber', 'blue', 'red'],
  );
});

test('buildPriorityActions caps the total action count at five items', () => {
  const actions = buildPriorityActions(
    ['Weakness one', 'Weakness two', 'Weakness three'],
    [
      'Improvement one',
      'Improvement two',
      'Improvement three',
      'Improvement four',
      'Improvement five',
    ],
  );

  assert.equal(actions.length, 5);
  assert.deepEqual(
    actions.map((action) => action.id),
    ['w-0', 'w-1', 'i-2', 'i-3', 'i-4'],
  );
});
