import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import VisitActions from './VisitActions';

vi.mock('axios');

function show(job: { id: string; status: string; canChange?: boolean }) {
  const queryClient = new QueryClient();
  const reload = vi.spyOn(queryClient, 'invalidateQueries');
  render(<QueryClientProvider client={queryClient}><MemoryRouter><VisitActions job={job} /></MemoryRouter></QueryClientProvider>);
  return reload;
}

describe('VisitActions', () => {
  beforeEach(() => vi.clearAllMocks());

  it('links to rescheduling, and cancels only after a second click', async () => {
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'j-1', status: 'cancelled' } });
    const reload = show({ id: 'j-1', status: 'scheduled', canChange: true });
    expect(screen.getByRole('link', { name: 'Reschedule' })).toHaveAttribute('href', '/visits/j-1/reschedule');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel visit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel visit' }));
    expect(axios.post).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Yes, cancel it' }));
    await waitFor(() => expect(reload).toHaveBeenCalledWith({ queryKey: ['account'] }));
    expect(axios.post).toHaveBeenCalledWith('/api/v1/booking/j-1/cancel');
  });

  it('explains a refusal', async () => {
    show({ id: 'j-1', status: 'draft', canChange: true });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel visit' }));
    vi.mocked(axios.post).mockRejectedValueOnce({ response: { data: { error: 'It is too close to this visit.' } } });
    fireEvent.click(screen.getByRole('button', { name: 'Yes, cancel it' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('too close');
    vi.mocked(axios.post).mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, cancel it' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('try again or contact us'));
  });

  it('points to the office when the visit can no longer change online', () => {
    show({ id: 'j-1', status: 'scheduled', canChange: false });
    expect(screen.getByText(/please contact us/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows nothing for a visit under way', () => {
    show({ id: 'j-1', status: 'in_progress' });
    expect(screen.queryByText(/contact us/)).not.toBeInTheDocument();
  });
});
