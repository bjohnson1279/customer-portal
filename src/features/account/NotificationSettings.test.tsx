import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import NotificationSettings from './NotificationSettings';

vi.mock('axios');

describe('NotificationSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads preferences, toggles channels, and saves updates', async () => {
    (axios.get as any).mockResolvedValueOnce({
      data: {
        smsEnabled: true,
        emailEnabled: true,
        voiceEnabled: false,
        pushEnabled: false,
        quietHoursStart: '22:00:00',
        quietHoursEnd: '08:00:00',
      },
    });
    (axios.put as any).mockResolvedValueOnce({ data: { ok: true } });

    render(<NotificationSettings />);

    await waitFor(() => {
      expect(screen.getByText('Notification Preferences')).toBeInTheDocument();
    });

    const smsCheckbox = screen.getByLabelText(/SMS Text Messages/i);
    fireEvent.click(smsCheckbox);

    fireEvent.click(screen.getByRole('button', { name: /Save Preferences/i }));

    await waitFor(() => {
      expect(axios.put).toHaveBeenCalledWith(
        '/api/v1/customers/cust-123/preferences',
        expect.objectContaining({ smsEnabled: false, emailEnabled: true })
      );
      expect(screen.getByText('Settings saved!')).toBeInTheDocument();
    });
  });
});
