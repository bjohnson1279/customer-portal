import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import BookingForm from './BookingForm';

vi.mock('axios');

describe('BookingForm', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it('loads customer properties and submits a booking request', async () => {
    (axios.get as any).mockResolvedValueOnce({
      data: {
        id: '33333333-3333-3333-3333-333333333331',
        properties: [{ id: 'prop-1', address: '456 Oak Ave' }],
      },
    });
    (axios.post as any).mockResolvedValueOnce({ data: { id: 'job-1' } });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <BookingForm />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('456 Oak Ave')).toBeInTheDocument();
    });

    const dateInput = document.querySelector('input[type="datetime-local"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2026-12-15T10:00' } });

    const notesInput = screen.getByPlaceholderText(/Describe the pest issue/i);
    fireEvent.change(notesInput, { target: { value: 'Ants in kitchen' } });

    fireEvent.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        '/api/v1/jobs',
        expect.objectContaining({
          propertyId: 'prop-1',
          notes: 'Ants in kitchen',
          status: 'draft',
        })
      );
    });
  });

  it('says so when the booking is refused', async () => {
    (axios.get as any).mockResolvedValueOnce({ data: { id: 'c1', properties: [{ id: 'prop-1', address: '456 Oak Ave' }] } });
    (axios.post as any).mockRejectedValueOnce({ response: { status: 403 } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <BookingForm />
        </MemoryRouter>
      </QueryClientProvider>
    );
    await screen.findByText('456 Oak Ave');
    fireEvent.change(document.querySelector('input[type="datetime-local"]')!, { target: { value: '2026-12-15T10:00' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('contact us');
  });
});
