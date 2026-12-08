import assert from 'node:assert/strict';
import test from 'node:test';
import { stockLabel } from './label.mjs';

test('shows available units', () => {
  assert.equal(stockLabel({ available: 3 }), '3 in stock');
});
