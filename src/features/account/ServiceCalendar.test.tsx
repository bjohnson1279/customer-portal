import { useEffect } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ServiceCalendar from './ServiceCalendar';
import { fetchCalendarPages } from './calendarPages';

vi.mock('@fullcalendar/react', () => ({
  default: ({ events }: any) => {
    useEffect(() => {
      if (typeof events === 'function') {
        events({ startStr: '2026-11-01', endStr: '2026-12-01' }, () => {}, () => {});
      }
    }, [events]);
    return <div data-testid="customer-calendar">Calendar</div>;
  },
}));
vi.mock('@fullcalendar/daygrid', () => ({ default: {} }));
vi.mock('./calendarPages', () => ({
  fetchCalendarPages: vi.fn(),
}));

describe('ServiceCalendar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders customer service calendar heading and fetches calendar pages', async () => {
    vi.mocked(fetchCalendarPages).mockResolvedValueOnce([]);

    render(<ServiceCalendar />);

    expect(screen.getByText('My Service Calendar')).toBeInTheDocument();
    expect(screen.getByTestId('customer-calendar')).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchCalendarPages).toHaveBeenCalled();
    });
  });
});
