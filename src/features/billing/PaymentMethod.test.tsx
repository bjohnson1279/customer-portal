import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { PaymentMethod } from './PaymentMethod';

vi.mock('axios');

describe('PaymentMethod', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates last 4 digits before submitting', async () => {
    render(<PaymentMethod />);

    fireEvent.change(screen.getByLabelText(/Account Holder Name/i), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText(/Last 4 Digits/i), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Payment Method/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/last 4 digits/i);
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('submits valid payment method and shows confirmation', async () => {
    (axios.post as any).mockResolvedValueOnce({ data: { id: 'pm-1' } });
    render(<PaymentMethod />);

    fireEvent.change(screen.getByLabelText(/Payment Type/i), { target: { value: 'ach' } });
    fireEvent.change(screen.getByLabelText(/Account Holder Name/i), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText(/Last 4 Digits/i), { target: { value: '4242' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Payment Method/i }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith('/api/v1/finance/payments', {
        method: 'ach',
        cardholderName: 'Jane Doe',
        last4: '4242',
      });
      expect(screen.getByRole('status')).toHaveTextContent(/Payment method saved/i);
    });
  });
});
