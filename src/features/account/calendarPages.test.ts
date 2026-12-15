import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { fetchCalendarPages } from './calendarPages';

vi.mock('axios');

describe('fetchCalendarPages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('accumulates paginated calendar responses until x-has-more is false', async () => {
    (axios.get as any)
      .mockResolvedValueOnce({
        data: [{ id: 'ev-1' }],
        headers: { 'x-has-more': 'true', 'x-next-cursor': 'cursor-2' },
      })
      .mockResolvedValueOnce({
        data: [{ id: 'ev-2' }],
        headers: { 'x-has-more': 'false', 'x-next-cursor': '' },
      });

    const events = await fetchCalendarPages({ startStr: '2026-11-01', endStr: '2026-12-01' });
    expect(events).toEqual([{ id: 'ev-1' }, { id: 'ev-2' }]);
    expect(axios.get).toHaveBeenCalledTimes(2);
  });

  it('throws when x-has-more is true but cursor does not advance', async () => {
    (axios.get as any).mockResolvedValueOnce({
      data: [{ id: 'ev-1' }],
      headers: { 'x-has-more': 'true', 'x-next-cursor': '' },
    });

    await expect(
      fetchCalendarPages({ startStr: '2026-11-01', endStr: '2026-12-01' })
    ).rejects.toThrow(/could not load its next page/i);
  });
});

describe('projected visits and the countdown', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('fetches projected visits with the session token', async () => {
    const { fetchProjectedVisits } = await import('./calendarPages');
    sessionStorage.setItem('crm_access_token', 'tok');
    (axios.get as any).mockResolvedValueOnce({ data: [{ id: 'projected-c-1' }] });
    expect(await fetchProjectedVisits({ startStr: 'a', endStr: 'b' })).toEqual([{ id: 'projected-c-1' }]);
    expect(axios.get).toHaveBeenCalledWith('/api/v1/visit-calendar/projected', { params: { from: 'a', through: 'b' }, signal: undefined, headers: { Authorization: 'Bearer tok' } });
    sessionStorage.clear();
    (axios.get as any).mockResolvedValueOnce({ data: null });
    expect(await fetchProjectedVisits({ startStr: 'a', endStr: 'b' })).toEqual([]);
    expect((axios.get as any).mock.calls[1][1].headers).toBeUndefined();
  });

  it('picks the next upcoming visit, booked first on the same day', async () => {
    const { nextVisit } = await import('./calendarPages');
    const now = new Date(2026, 11, 15, 9, 0);
    expect(nextVisit([], now)).toBeNull();
    expect(nextVisit([
      { status: 'completed', start: new Date(2026, 11, 16).toISOString() },
      { status: 'cancelled', start: new Date(2026, 11, 16).toISOString() },
      { status: 'scheduled', start: new Date(2026, 11, 14).toISOString() },
      { status: 'scheduled', start: 'not a date' },
      { status: 'scheduled' },
    ], now)).toBeNull();
    const pick = nextVisit([
      { status: 'projected', start: '2026-12-18', allDay: true, title: 'p' },
      { status: 'scheduled', start: new Date(2026, 11, 18, 10).toISOString(), title: 'b' },
      { status: 'projected', start: '2026-12-17', allDay: true, title: 'q' },
    ], now);
    expect(pick?.title).toBe('q');
    expect(nextVisit([
      { status: 'projected', start: '2026-12-18', allDay: true, title: 'p' },
      { status: 'scheduled', start: new Date(2026, 11, 18, 10).toISOString(), title: 'b' },
    ], now)?.title).toBe('b'); // a booked time beats a projected date
    expect(nextVisit([
      { status: 'projected', start: '2026-12-18', allDay: true, title: 'p' },
      { status: 'scheduled', start: new Date(2026, 11, 18, 12).toISOString(), title: 'b' },
    ], now)?.title).toBe('b'); // a booked visit beats a projection at the same moment
    expect(nextVisit([{ status: 'in_progress', start: new Date(2026, 11, 15, 8).toISOString(), title: 'now' }], now)?.title).toBe('now');
    expect(nextVisit([{ status: 'projected', start: '2026-12-15', allDay: true, title: 'today' }], now)?.title).toBe('today');
  });

  it('phrases the countdown by calendar day', async () => {
    const { countdown } = await import('./calendarPages');
    const now = new Date(2026, 11, 15, 23, 0);
    expect(countdown(new Date(2026, 11, 15, 23, 30), now)).toBe('today');
    expect(countdown(new Date(2026, 11, 16, 1, 0), now)).toBe('tomorrow');
    expect(countdown(new Date(2026, 11, 20, 9, 0), now)).toBe('in 5 days');
    expect(countdown(new Date(2026, 11, 14), now)).toBe('today');
  });
});
