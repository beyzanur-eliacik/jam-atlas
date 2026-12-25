import { describe, expect, it } from 'vitest';
import { computeEventStage } from '../../src/lib/event-stage.js';
import { applyTemplateVariables } from '../../src/services/announcement.service.js';

describe('etkinlik asama hesaplayici ve sablon degiskenleri', () => {
  it('sunucu saatine gore aktif asamayi ve siradaki geri sayimi hesaplar', () => {
    const now = new Date('2026-05-10T12:00:00Z');
    const result = computeEventStage(
      {
        applicationStartsAt: new Date('2026-05-01T00:00:00Z'),
        applicationEndsAt: new Date('2026-05-15T23:59:59Z'),
        trainingStartsAt: new Date('2026-05-20T09:00:00Z'),
        trainingEndsAt: new Date('2026-05-25T18:00:00Z'),
        jamStartsAt: new Date('2026-05-29T18:00:00Z'),
        jamEndsAt: new Date('2026-05-31T18:00:00Z'),
        resultsAt: new Date('2026-06-02T18:00:00Z'),
      },
      now,
    );

    expect(result.currentStage).toBe('application');
    expect(result.countdown?.label).toBe('Başvuru Bitişi');
  });

  it('e-posta sablonundaki yer tutuculari doldurur', () => {
    const rendered = applyTemplateVariables('Merhaba {{fullName}}, {{eventTitle}} basliyor!', {
      fullName: 'Deniz Kaya',
      eventTitle: 'BAUN Jam 2026',
    });
    expect(rendered).toBe('Merhaba Deniz Kaya, BAUN Jam 2026 basliyor!');
  });
});
