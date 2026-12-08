import assert from 'node:assert/strict';
import test from 'node:test';
import { stockResponse } from './api/stock.mjs';
import { stockLabel } from './client/label.mjs';

test('renders the public stock response for a legacy item', () => {
  assert.equal(stockLabel(stockResponse({ onHand: 3 })), '3 in stock');
});
