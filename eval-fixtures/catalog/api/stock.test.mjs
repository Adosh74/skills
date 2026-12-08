import assert from 'node:assert/strict';
import test from 'node:test';
import { stockResponse } from './stock.mjs';

test('existing clients can read stock for a legacy item', () => {
  assert.equal(stockResponse({ onHand: 3 }).available, 3);
});
