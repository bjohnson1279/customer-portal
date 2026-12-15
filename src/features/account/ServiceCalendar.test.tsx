import { useEffect } from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ServiceCalendar from './ServiceCalendar';
import { fetchCalendarPages, fetchProjectedVisits } from './calendarPages';

const calendar = vi.hoisted(() => ({ success: vi.fn(), failure: vi.fn() }));
vi.mock('@fullcalendar/react', () => ({
  default: ({ events, eventClick }: any) => {
    useEffect(() => {
      if (typeof events === 'function') {
        events({ startStr: '2026-11-01', endStr: '2026-12-01' }, calendar.success, calendar.failure);
      }
    }, [events]);
    return (
      <div data-testid="customer-calendar">
        Calendar
        <button onClick={() => eventClick({ event: { title: 'Projected: Client - 12 Elm St', start: new Date(2026, 11, 20), end: null, allDay: true, extendedProps: { status: 'projected' } } })}>open projected</button>
      </div>
    );
  },
}));
vi.mock('@fullcalendar/daygrid', () => ({ default: {} }));
vi.mock('./calendarPages', async () => {
  const actual = await vi.importActual<typeof import('./calendarPages')>('./calendarPages');
  return { ...actual, fetchCalendarPages: vi.fn(), fetchProjectedVisits: vi.fn() };
});

describe('ServiceCalendar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchCalendarPages).mockResolvedValue([]);
    vi.mocked(fetchProjectedVisits).mockResolvedValue([]);
  });

  it('renders customer service calendar heading and fetches calendar pages', async () => {
    render(<ServiceCalendar />);

    expect(screen.getByText('My Service Calendar')).toBeInTheDocument();
    expect(screen.getByTestId('customer-calendar')).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchCalendarPages).toHaveBeenCalled();
    });
  });

  it('never sends a fixed customer id; the API scopes to the signed-in customer', async () => {
    render(<ServiceCalendar />);
    await waitFor(() => expect(calendar.success).toHaveBeenCalled());
    for (const call of vi.mocked(fetchCalendarPages).mock.calls) expect(call[1]).toEqual({});
  });

  it('merges booked and projected visits, and keeps booked ones when projections fail', async () => {
    vi.mocked(fetchCalendarPages).mockResolvedValue([{ id: 'j-1', status: 'scheduled' }]);
    vi.mocked(fetchProjectedVisits).mockResolvedValue([{ id: 'projected-c-1', status: 'projected' }]);
    render(<ServiceCalendar />);
    await waitFor(() => expect(calendar.success).toHaveBeenCalledWith([{ id: 'j-1', status: 'scheduled' }, { id: 'projected-c-1', status: 'projected' }]));

    vi.clearAllMocks();
    vi.mocked(fetchCalendarPages).mockResolvedValue([{ id: 'j-2', status: 'scheduled' }]);
    vi.mocked(fetchProjectedVisits).mockRejectedValue(new Error('down'));
    render(<ServiceCalendar />);
    await waitFor(() => expect(calendar.success).toHaveBeenCalledWith([{ id: 'j-2', status: 'scheduled' }]));
  });

  it('counts down to the next booked visit', async () => {
    const start = new Date(Date.now() + 3 * 864e5);
    vi.mocked(fetchCalendarPages).mockResolvedValue([{ id: 'j-1', status: 'scheduled', start: start.toISOString(), title: 'Visit' }]);
    render(<ServiceCalendar />);
    expect(await screen.findByTestId('next-visit')).toHaveTextContent('Your next service visit is in 3 days');
  });

  it('counts down to a projected visit when nothing is booked', async () => {
    const day = new Date(Date.now() + 864e5);
    const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    vi.mocked(fetchProjectedVisits).mockResolvedValue([{ id: 'p', status: 'projected', start: date, allDay: true }]);
    render(<ServiceCalendar />);
    expect(await screen.findByTestId('next-visit')).toHaveTextContent('Your next service is due tomorrow');
  });

  it('shows no countdown without upcoming visits or when loading fails', async () => {
    vi.mocked(fetchCalendarPages).mockRejectedValue(new Error('offline'));
    render(<ServiceCalendar />);
    expect(await screen.findByRole('alert')).toHaveTextContent('offline');
    expect(screen.queryByTestId('next-visit')).not.toBeInTheDocument();
  });

  it('describes a projected visit as not booked yet', async () => {
    render(<ServiceCalendar />);
    fireEvent.click(screen.getByText('open projected'));
    expect(await screen.findByText('not booked yet')).toBeInTheDocument();
    expect(screen.getByText(new Date(2026, 11, 20).toLocaleDateString([], { dateStyle: 'medium' }))).toBeInTheDocument();
  });
});
