import { describe, expect, it } from 'vitest';
import { calculatePayoutAmount } from '../../src/services/payout.service.js';

describe('calculatePayoutAmount', () => {
  it('saatlik tarife ve dakika bazli hakedisi dogru hesaplar', () => {
    expect(calculatePayoutAmount(600, 90)).toBe(900);
    expect(calculatePayoutAmount(500, 45)).toBe(375);
    expect(calculatePayoutAmount(400, 0)).toBe(0);
  });

  it('ondalikli sonuclari 2 haneye yuvarlar', () => {
    expect(calculatePayoutAmount(100, 20)).toBe(33.33);
  });
});
