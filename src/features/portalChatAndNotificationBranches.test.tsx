import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

const { mockGet, mockPost, mockPut } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockPut: vi.fn(),
}));

vi.mock('axios', () => ({
  default: {
    get: mockGet,
    post: mockPost,
    put: mockPut,
  },
}));

import CustomerChatWidget from './chat/CustomerChatWidget';
import NotificationSettings from './account/NotificationSettings';

function wrapQuery(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('Customer Portal ChatWidget & NotificationSettings deep branches', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('CustomerChatWidget: starts new conversation when empty, changes topic, and closes drawer', async () => {
    mockGet.mockResolvedValue({ data: [] });
    mockPost.mockResolvedValueOnce({ data: { id: 'conv-new' } });

    wrapQuery(<CustomerChatWidget />);
    fireEvent.click(screen.getByTitle('Live Support Chat'));
    await waitFor(() => expect(screen.getByText('How can we help today?')).toBeInTheDocument());

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Billing & Invoices' } });
    fireEvent.change(screen.getByPlaceholderText(/Type your message to start chat/i), {
      target: { value: 'Question about my bill' },
    });
    fireEvent.click(screen.getByTitle('Send Message'));

    await waitFor(() =>
      expect(mockPost).toHaveBeenCalledWith(
        '/api/v1/comms/chat/conversations',
        expect.objectContaining({ subject: 'Billing & Invoices', initialMessage: 'Question about my bill', senderType: 'CUSTOMER' })
      )
    );

    fireEvent.click(screen.getByTitle('Close chat'));
    expect(screen.queryByText('Live Support & Dispatch')).not.toBeInTheDocument();
  });

  it('CustomerChatWidget: renders active conversation messages, WAITING_ON_AGENT & RESOLVED banners, and sends reply', async () => {
    mockGet.mockImplementation((url: string) => {
      if (url.includes('?customerId=')) {
        return Promise.resolve({
          data: [{ id: 'conv-1', customerId: 'c1', status: 'WAITING_ON_AGENT', subject: 'Ants in kitchen', lastMessageAt: '2026-11-28T10:00:00Z' }],
        });
      }
      return Promise.resolve({
        data: {
          id: 'conv-1',
          status: 'WAITING_ON_AGENT',
          messages: [
            { id: 'm1', senderType: 'CUSTOMER', messageText: 'Hello!', createdAt: '2026-11-28T10:00:00Z' },
            { id: 'm2', senderType: 'CSR', messageText: 'On it!', createdAt: '' },
          ],
        },
      });
    });
    mockPost.mockResolvedValueOnce({ data: { id: 'm3' } });

    const { unmount } = wrapQuery(<CustomerChatWidget />);
    fireEvent.click(screen.getByTitle('Live Support Chat'));

    await waitFor(() => expect(screen.getByText('Hello!')).toBeInTheDocument());
    expect(screen.getByText('Support Agent')).toBeInTheDocument();
    expect(screen.getByText('Just now')).toBeInTheDocument();
    expect(screen.getByText(/Representative is reviewing your message/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Type a reply...'), { target: { value: 'Thanks!' } });
    fireEvent.click(screen.getByTitle('Send Message'));
    await waitFor(() =>
      expect(mockPost).toHaveBeenCalledWith('/api/v1/comms/chat/conversations/conv-1/messages', {
        senderType: 'CUSTOMER',
        messageText: 'Thanks!',
      })
    );
    unmount();

    // RESOLVED banner branch
    mockGet.mockImplementation((url: string) => {
      if (url.includes('?customerId=')) {
        return Promise.resolve({
          data: [{ id: 'conv-2', customerId: 'c1', status: 'RESOLVED', lastMessageAt: '2026-11-28T10:00:00Z', messages: [] }],
        });
      }
      return Promise.resolve({ data: { id: 'conv-2', status: 'RESOLVED', messages: [] } });
    });
    wrapQuery(<CustomerChatWidget />);
    fireEvent.click(screen.getByTitle('Live Support Chat'));
    await waitFor(() => expect(screen.getByText(/This conversation has been marked resolved/i)).toBeInTheDocument());
  });

  it('NotificationSettings: fallback mock on GET error, full opt-out warning, quiet hours, save success & failure', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockGet.mockRejectedValueOnce(new Error('prefs 500'));
    mockPut.mockResolvedValueOnce({ data: { ok: true } }).mockRejectedValueOnce(new Error('save failed'));

    render(<NotificationSettings />);
    await waitFor(() => expect(screen.getByText('Notification Preferences')).toBeInTheDocument());
    expect(warnSpy).toHaveBeenCalled();

    // Toggle SMS and Email off -> fully opted out banner appears
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]); // sms off
    fireEvent.click(checkboxes[1]); // email off
    expect(screen.getByText('You are fully opted out')).toBeInTheDocument();

    // Toggle voice on -> banner disappears
    fireEvent.click(checkboxes[2]);
    expect(screen.queryByText('You are fully opted out')).not.toBeInTheDocument();

    // Update quiet hours
    const timeInputs = document.querySelectorAll('input[type="time"]');
    fireEvent.change(timeInputs[0], { target: { value: '21:30' } });
    fireEvent.change(timeInputs[1], { target: { value: '07:30' } });

    // Save success
    fireEvent.click(screen.getByText('Save Preferences'));
    await waitFor(() => expect(screen.getByText('Settings saved!')).toBeInTheDocument());

    // Save error
    fireEvent.click(screen.getByText('Save Preferences'));
    await waitFor(() => expect(errSpy).toHaveBeenCalledWith('Failed to save preferences', expect.any(Error)));
  });
});
