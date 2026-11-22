import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import BookingWizard from './BookingWizard';

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('BookingWizard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches available slots, selects a slot, and confirms booking', async () => {
    vi.mocked(axios.get).mockResolvedValueOnce({
      data: [
        { time: '09:00', available: true },
        { time: '14:00', available: false },
      ],
    } as any);
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'job-1' } } as any);

    render(<BookingWizard />);

    await waitFor(() => {
      expect(screen.getByText('Book a Service')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /9:00 AM/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /9:00 AM/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm/i }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        '/api/v1/booking',
        expect.objectContaining({ time: '09:00' })
      );
      expect(screen.getByText('Booking Confirmed!')).toBeInTheDocument();
    });
  });
});
