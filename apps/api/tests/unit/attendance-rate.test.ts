import { describe, expect, it } from 'vitest';
import { calculateAttendanceRate } from '../../src/services/attendance.service.js';

describe('calculateAttendanceRate', () => {
  it('PRESENT, LATE ve EXCUSED durumlarini katilim sayar', () => {
    const result = calculateAttendanceRate(
      [{ status: 'PRESENT' }, { status: 'LATE' }, { status: 'EXCUSED' }, { status: 'ABSENT' }],
      4,
      75,
    );
    expect(result.attendedCount).toBe(3);
    expect(result.ratePercent).toBe(75);
    expect(result.meetsThreshold).toBe(true);
  });

  it('esigin altinda kalindiginda meetsThreshold false doner', () => {
    const result = calculateAttendanceRate([{ status: 'PRESENT' }, { status: 'ABSENT' }], 4, 75);
    expect(result.ratePercent).toBe(25);
    expect(result.meetsThreshold).toBe(false);
  });
});
