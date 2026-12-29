import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import RescheduleVisit from './RescheduleVisit';

vi.mock('axios');

const visit = { id: 'j-1', status: 'scheduled', propertyId: 'p-1', scheduledStart: '2027-01-04T17:00:00Z', scheduledEnd: '2027-01-04T21:00:00Z', canChange: true };
const slots = [{ time: '08:00', available: true }, { time: '10:00', available: false }];

function show(job: object | Error = visit, openTimes = slots) {
  vi.mocked(axios.get).mockImplementation(async url => {
    if (url === '/api/v1/booking/slots') return { data: openTimes };
    if (job instanceof Error) throw job;
    return { data: { id: 'c-1', properties: [{ id: 'p-1', address: '100 First Ave' }], jobs: [job] } };
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/visits/j-1/reschedule']}>
        <Routes><Route path="/visits/:id/reschedule" element={<RescheduleVisit />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const pick = async () => {
  fireEvent.change(await screen.findByLabelText('Date'), { target: { value: '2027-01-05' } });
  fireEvent.click(await screen.findByLabelText('8:00 AM to 12:00 PM'));
};
const submit = () => screen.getByRole('button', { name: 'Move this visit' });

describe('RescheduleVisit', () => {
  beforeEach(() => vi.clearAllMocks());

  it('offers the open times for this visit, at its own length, and moves it', async () => {
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'j-1', status: 'scheduled' } });
    show();
    expect(await screen.findByText('100 First Ave')).toBeInTheDocument();
    expect(submit()).toBeDisabled();
    await pick();
    expect(axios.get).toHaveBeenCalledWith('/api/v1/booking/slots', { params: { date: '2027-01-05', jobId: 'j-1' } });
    expect(screen.queryByLabelText(/^10:00 AM/)).not.toBeInTheDocument();
    fireEvent.click(submit());
    expect(await screen.findByText('Your visit has moved')).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledWith('/api/v1/booking/j-1/reschedule', { date: '2027-01-05', time: '08:00' });
    expect(screen.getByText(/January 5, 8:00 AM to 12:00 PM/)).toBeInTheDocument();
    expect(screen.queryByText(/while our office confirms/)).not.toBeInTheDocument();
  });

  it('says a request still needs confirming after it moves', async () => {
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'j-1', status: 'draft' } });
    show({ ...visit, status: 'draft' });
    await pick();
    fireEvent.click(submit());
    expect(await screen.findByText(/while our office confirms/)).toBeInTheDocument();
  });

  it('explains a refusal and asks for another time', async () => {
    vi.mocked(axios.post).mockRejectedValueOnce({ response: { data: { error: 'That time is no longer available.' } } });
    show();
    await pick();
    fireEvent.click(submit());
    expect(await screen.findByRole('alert')).toHaveTextContent('no longer available');
    expect(submit()).toBeDisabled();
    vi.mocked(axios.post).mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(screen.getByLabelText('8:00 AM to 12:00 PM'));
    fireEvent.click(submit());
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('try again or contact us'));
  });

  it('sends the customer to the office when the visit cannot change online', async () => {
    show({ ...visit, canChange: false });
    expect(await screen.findByText(/cannot be changed online/)).toBeInTheDocument();
  });

  it('says so when the visit cannot be loaded', async () => {
    show(new Error('down'));
    expect(await screen.findByRole('alert')).toHaveTextContent('could not load your visit');
  });
});
