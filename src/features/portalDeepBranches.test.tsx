import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import CustomerChatWidget from './chat/CustomerChatWidget';
import NotificationSettings from './account/NotificationSettings';
import BookingWizard from './booking/BookingWizard';
import SurveyWidget from './account/SurveyWidget';
import { PaymentMethod } from './billing/PaymentMethod';

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('Customer Portal Deep Branch Coverage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
  });

  describe('CustomerChatWidget', () => {
    it('opens empty state, changes inquiry topic, starts new conversation, and closes', async () => {
      vi.mocked(axios.get).mockResolvedValue({ data: [] } as any);
      vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'conv-new' } } as any);

      renderWithQuery(<CustomerChatWidget />);

      fireEvent.click(screen.getByTitle('Live Support Chat'));
      await waitFor(() => {
        expect(screen.getByText(/How can we help today/i)).toBeInTheDocument();
      });

      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: 'Billing & Invoices' } });

      const input = screen.getByPlaceholderText(/Type your message to start chat/i);
      fireEvent.change(input, { target: { value: 'Question about invoice #42' } });
      fireEvent.click(screen.getByTitle('Send Message'));

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith('/api/v1/comms/chat/conversations', {
          customerId: '33333333-3333-3333-3333-333333333331',
          subject: 'Billing & Invoices',
          initialMessage: 'Question about invoice #42',
          senderType: 'CUSTOMER',
        });
      });

      fireEvent.click(screen.getByTitle('Close chat'));
      expect(screen.queryByText(/Live Support & Dispatch/i)).not.toBeInTheDocument();
    });

    it('renders active conversation with CSR/customer messages, status banners, and sends reply', async () => {
      const conv = {
        id: 'conv-1',
        customerId: '33333333-3333-3333-3333-333333333331',
        status: 'RESOLVED',
        subject: 'Technician ETA & Route',
        lastMessageAt: '2026-06-01T12:00:00Z',
        messages: [
          { id: 'm1', senderType: 'CUSTOMER', messageText: 'When will tech arrive?', createdAt: '2026-06-01T11:55:00Z' },
          { id: 'm2', senderType: 'CSR', senderName: 'Sam', messageText: 'Arriving at 2pm!', createdAt: '' },
        ],
      };
      vi.mocked(axios.get).mockImplementation((url: string) => {
        if (url.includes('conversations/conv-1')) return Promise.resolve({ data: conv } as any);
        return Promise.resolve({ data: [conv] } as any);
      });
      vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'm3' } } as any);

      renderWithQuery(<CustomerChatWidget />);
      fireEvent.click(screen.getByTitle('Live Support Chat'));

      await waitFor(() => {
        expect(screen.getByText('When will tech arrive?')).toBeInTheDocument();
        expect(screen.getByText('Arriving at 2pm!')).toBeInTheDocument();
        expect(screen.getByText(/This conversation has been marked resolved/i)).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Type a reply/i), { target: { value: 'Thanks!' } });
      fireEvent.click(screen.getByTitle('Send Message'));

      await waitFor(() => {
        expect(axios.post).toHaveBeenCalledWith('/api/v1/comms/chat/conversations/conv-1/messages', {
          senderType: 'CUSTOMER',
          messageText: 'Thanks!',
        });
      });
    });

    it('shows WAITING_ON_AGENT indicator when representative is reviewing', async () => {
      const conv = {
        id: 'conv-2',
        customerId: '33333333-3333-3333-3333-333333333331',
        status: 'WAITING_ON_AGENT',
        subject: 'Pest Report',
        lastMessageAt: '2026-06-01T12:00:00Z',
        messages: [{ id: 'm1', senderType: 'CUSTOMER', messageText: 'Saw ants', createdAt: '2026-06-01T12:00:00Z' }],
      };
      vi.mocked(axios.get).mockImplementation((url: string) => {
        if (url.includes('conversations/conv-2')) return Promise.resolve({ data: conv } as any);
        return Promise.resolve({ data: [conv] } as any);
      });

      renderWithQuery(<CustomerChatWidget />);
      fireEvent.click(screen.getByTitle('Live Support Chat'));

      await waitFor(() => {
        expect(screen.getByText(/Representative is reviewing your message/i)).toBeInTheDocument();
      });
    });
  });

  describe('NotificationSettings', () => {
    it('falls back to default preferences on GET error, shows opt-out banner, edits quiet hours, and saves', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(axios.get).mockRejectedValueOnce(new Error('offline'));
      vi.mocked(axios.put)
        .mockResolvedValueOnce({ data: { ok: true } } as any)
        .mockRejectedValueOnce(new Error('save failed'));

      render(<NotificationSettings />);

      await waitFor(() => {
        expect(screen.getByText('Notification Preferences')).toBeInTheDocument();
      });

      const checkboxes = screen.getAllByRole('checkbox');
      // Turn off SMS & Email -> opted out banner appears
      fireEvent.click(checkboxes[0]);
      fireEvent.click(checkboxes[1]);
      expect(screen.getByText(/You are fully opted out/i)).toBeInTheDocument();

      // Turn on Voice -> opted out banner disappears
      fireEvent.click(checkboxes[2]);
      expect(screen.queryByText(/You are fully opted out/i)).not.toBeInTheDocument();

      // Update quiet hours inputs
      const timeInputs = document.querySelectorAll('input[type="time"]');
      fireEvent.change(timeInputs[0], { target: { value: '21:30' } });
      fireEvent.change(timeInputs[1], { target: { value: '07:30' } });

      // Save success
      fireEvent.click(screen.getByRole('button', { name: /Save Preferences/i }));
      await waitFor(() => {
        expect(axios.put).toHaveBeenCalledWith(
          '/api/v1/customers/cust-123/preferences',
          expect.objectContaining({ quietHoursStart: '21:30:00', quietHoursEnd: '07:30:00', voiceEnabled: true })
        );
        expect(screen.getByText('Settings saved!')).toBeInTheDocument();
      });

      // Save failure catch path
      fireEvent.click(screen.getByRole('button', { name: /Save Preferences/i }));
      await waitFor(() => {
        expect(errSpy).toHaveBeenCalled();
      });

      warnSpy.mockRestore();
      errSpy.mockRestore();
    });
  });

  describe('BookingWizard', () => {
    it('falls back to default slots on GET error, resets time on date change, and handles POST error', async () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(axios.get).mockRejectedValue(new Error('slots unavailable'));
      vi.mocked(axios.post).mockRejectedValueOnce(new Error('booking failed'));

      render(<BookingWizard />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /^8:00 AM$/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /^12:00 PM$/i })).toBeDisabled();
        expect(screen.getByRole('button', { name: /^2:00 PM$/i })).toBeEnabled();
      });

      fireEvent.click(screen.getByRole('button', { name: /^2:00 PM$/i }));
      const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
      fireEvent.change(dateInput, { target: { value: '2026-07-01' } });

      fireEvent.click(screen.getByRole('button', { name: /8:00 AM/i }));
      fireEvent.click(screen.getByRole('button', { name: /Confirm Booking/i }));

      await waitFor(() => {
        expect(errSpy).toHaveBeenCalled();
        expect(screen.getByText('Book a Service')).toBeInTheDocument();
      });
      errSpy.mockRestore();
    });
  });

  describe('SurveyWidget', () => {
    it('immediately renders Thank You when survey already has a response', async () => {
      vi.mocked(axios.get).mockResolvedValueOnce({ data: { id: 'srv-done', response: { npsScore: 10 } } } as any);
      render(<SurveyWidget surveyId="srv-done" />);
      await waitFor(() => {
        expect(screen.getByText('Thank You!')).toBeInTheDocument();
      });
    });

    it('displays all NPS score label buckets on hover/select and handles GET/POST errors', async () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(axios.get).mockRejectedValueOnce(new Error('fetch err'));
      vi.mocked(axios.post).mockRejectedValueOnce(new Error('submit err'));

      render(<SurveyWidget surveyId="srv-err" />);
      await waitFor(() => {
        expect(screen.getByText(/How was your service/i)).toBeInTheDocument();
      });

      const buckets: Array<[string, string]> = [
        ['1', 'Very Unsatisfied'],
        ['3', 'Unsatisfied'],
        ['5', 'Neutral'],
        ['7', 'Satisfied'],
        ['10', 'Very Satisfied'],
      ];
      for (const [btn, label] of buckets) {
        const b = screen.getByRole('button', { name: btn });
        fireEvent.mouseEnter(b);
        expect(screen.getByText(label)).toBeInTheDocument();
        fireEvent.mouseLeave(b);
      }

      fireEvent.click(screen.getByRole('button', { name: '3' }));
      fireEvent.click(screen.getByRole('button', { name: /Submit Feedback/i }));
      await waitFor(() => {
        expect(errSpy).toHaveBeenCalledTimes(2);
      });
      errSpy.mockRestore();
    });
  });

  describe('PaymentMethod', () => {
    it('surfaces server error and fallback error on POST failure', async () => {
      vi.mocked(axios.post)
        .mockRejectedValueOnce({ response: { data: { error: 'Card declined' } } })
        .mockRejectedValueOnce(new Error('network'));

      render(<PaymentMethod />);
      fireEvent.change(screen.getByLabelText(/Account Holder Name/i), { target: { value: 'Jane Doe' } });
      fireEvent.change(screen.getByLabelText(/Last 4 Digits/i), { target: { value: '4242' } });
      fireEvent.click(screen.getByRole('button', { name: /Save Payment Method/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Card declined');

      fireEvent.click(screen.getByRole('button', { name: /Save Payment Method/i }));
      expect(await screen.findByRole('alert')).toHaveTextContent(/Unable to save payment method right now/i);
    });
  });
});
