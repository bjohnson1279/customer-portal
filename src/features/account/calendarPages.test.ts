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
