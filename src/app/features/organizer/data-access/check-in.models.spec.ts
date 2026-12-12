import { ApiError } from '../../../core/http/api-error';
import { attendancePercent, type CheckInSummary, describeRejection } from './check-in.models';

const summary = (checkedIn: number, issued: number): CheckInSummary => ({
  eventId: 'e1',
  issued,
  checkedIn,
  remaining: issued - checkedIn,
  voided: 0,
  opensAt: '2026-12-20T13:00:00.000Z',
  closesAt: '2026-12-20T22:00:00.000Z',
});

describe('describeRejection', () => {
  it('explains door rejections with their string details as parameters', () => {
    const error = new ApiError('TICKET_ALREADY_CHECKED_IN', 'x', 409, {
      checkedInAt: '2026-12-20T18:42:00.000Z',
      ignored: 3,
    });
    expect(describeRejection(error)).toEqual({
      messageKey: 'checkIn.rejected.TICKET_ALREADY_CHECKED_IN',
      params: { checkedInAt: '2026-12-20T18:42:00.000Z' },
    });
  });

  it('handles rejections without details', () => {
    expect(describeRejection(new ApiError('TICKET_INVALID', 'x', 422))).toEqual({
      messageKey: 'checkIn.rejected.TICKET_INVALID',
      params: {},
    });
  });

  it('falls back to the generic error message for anything else', () => {
    expect(describeRejection(new ApiError('FORBIDDEN', 'x', 403))).toEqual({
      messageKey: 'errors.FORBIDDEN',
      params: {},
    });
    expect(describeRejection(new Error('boom'))).toEqual({
      messageKey: 'errors.UNKNOWN_ERROR',
      params: {},
    });
  });
});

describe('attendancePercent', () => {
  it('rounds the admitted share', () => {
    expect(attendancePercent(summary(1, 3))).toBe(33);
    expect(attendancePercent(summary(3, 3))).toBe(100);
  });

  it('is zero before any tickets exist', () => {
    expect(attendancePercent(summary(0, 0))).toBe(0);
    expect(attendancePercent(null)).toBe(0);
  });
});
