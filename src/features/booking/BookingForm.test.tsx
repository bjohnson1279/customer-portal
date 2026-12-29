import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import BookingForm from './BookingForm';
import { formatWindow } from './VisitTimePicker';

vi.mock('axios');

const account = {
  id: 'c-1',
  properties: [{ id: 'p-1', address: '100 First Ave', city: 'Lehi' }, { id: 'p-2', address: '200 Second Ave' }],
};
const slots = [{ time: '08:00', available: true }, { time: '10:00', available: false }, { time: '12:00', available: true }];

/** Answers the account and the open times; pass an Error to make one fail. */
function serve(accountData: unknown, ...slotResponses: unknown[]) {
  vi.mocked(axios.get).mockImplementation(async url => {
    const answer = url === '/api/v1/booking/slots' ? (slotResponses.length > 1 ? slotResponses.shift() : slotResponses[0]) : accountData;
    if (answer instanceof Error) throw answer;
    return { data: answer };
  });
}

function show() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={queryClient}><MemoryRouter><BookingForm /></MemoryRouter></QueryClientProvider>);
}

const pickDate = async (date = '2027-01-04') => fireEvent.change(await screen.findByLabelText('Date'), { target: { value: date } });
const submit = () => screen.getByRole('button', { name: 'Book this visit' });

describe('BookingForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('offers only the open times and books the chosen one', async () => {
    serve(account, slots);
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'j-1', status: 'scheduled' } });
    show();
    await pickDate();
    fireEvent.click(await screen.findByLabelText('12:00 PM to 2:00 PM'));
    expect(axios.get).toHaveBeenCalledWith('/api/v1/booking/slots', { params: { date: '2027-01-04' } });
    expect(screen.queryByLabelText('10:00 AM to 12:00 PM')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Service address'), { target: { value: 'p-2' } });
    fireEvent.change(screen.getByLabelText(/What do you need help with/), { target: { value: 'Ants in kitchen' } });
    fireEvent.click(submit());

    expect(await screen.findByText('Your visit is booked')).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledWith('/api/v1/booking', { propertyId: 'p-2', date: '2027-01-04', time: '12:00', notes: 'Ants in kitchen' });
    expect(screen.getByText('200 Second Ave')).toBeInTheDocument();
    expect(screen.getByText(/January 4, 12:00 PM to 2:00 PM/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
  });

  it('says a first booking still needs confirming', async () => {
    serve(account, slots);
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'j-1', status: 'draft' } });
    show();
    await pickDate();
    fireEvent.click(await screen.findByLabelText('8:00 AM to 10:00 AM'));
    fireEvent.click(submit());
    expect(await screen.findByText('Request sent')).toBeInTheDocument();
    expect(screen.queryByText('Your visit is booked')).not.toBeInTheDocument();
  });

  it('explains a refusal and reloads the open times', async () => {
    serve(account, slots, [{ time: '12:00', available: true }]);
    vi.mocked(axios.post).mockRejectedValueOnce({ response: { data: { error: 'That time is no longer available.' } } });
    show();
    await pickDate();
    fireEvent.click(await screen.findByLabelText('8:00 AM to 10:00 AM'));
    fireEvent.click(submit());
    expect(await screen.findByRole('alert')).toHaveTextContent('That time is no longer available.');
    await waitFor(() => expect(screen.queryByLabelText('8:00 AM to 10:00 AM')).not.toBeInTheDocument());
    expect(submit()).toBeDisabled();

    vi.mocked(axios.post).mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(screen.getByLabelText('12:00 PM to 2:00 PM'));
    fireEvent.click(submit());
    expect(await screen.findByText(/try again or contact us/)).toBeInTheDocument();
  });

  it('forgets the chosen time when the date changes, and says when a day is full', async () => {
    serve(account, slots, [{ time: '08:00', available: false }]);
    show();
    await pickDate();
    fireEvent.click(await screen.findByLabelText('8:00 AM to 10:00 AM'));
    expect(submit()).toBeEnabled();
    await pickDate('2027-01-09');
    expect(await screen.findByText(/Nothing is open on Saturday, January 9/)).toBeInTheDocument();
    expect(submit()).toBeDisabled();
  });

  it('says so when the open times cannot be loaded', async () => {
    serve(account, new Error('down'));
    show();
    await pickDate();
    expect(await screen.findByRole('alert')).toHaveTextContent('could not load the open times');
  });

  it('says so when the account cannot be loaded', async () => {
    serve(new Error('down'));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('could not load your account');
  });

  it('asks for a service address when the account has none', async () => {
    serve({ id: 'c-1', properties: [] });
    show();
    expect(await screen.findByText(/no service address yet/)).toBeInTheDocument();
  });

  it('labels windows around noon', () => {
    expect(formatWindow('10:00')).toBe('10:00 AM to 12:00 PM');
    expect(formatWindow('14:00')).toBe('2:00 PM to 4:00 PM');
    expect(formatWindow('08:00', 270)).toBe('8:00 AM to 12:30 PM');
  });
});
