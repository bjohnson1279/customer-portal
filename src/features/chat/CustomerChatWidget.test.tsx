import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import CustomerChatWidget from './CustomerChatWidget';

vi.mock('axios');

describe('CustomerChatWidget', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it('opens the chat panel and starts a new conversation', async () => {
    (axios.get as any).mockResolvedValue({ data: [] });
    (axios.post as any).mockResolvedValueOnce({ data: { id: 'conv-1' } });

    render(
      <QueryClientProvider client={queryClient}>
        <CustomerChatWidget />
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByTitle('Live Support Chat'));

    await waitFor(() => {
      expect(screen.getByText('How can we help today?')).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/Type your message to start chat/i);
    fireEvent.change(input, { target: { value: 'When will my tech arrive?' } });
    fireEvent.click(screen.getByTitle('Send Message'));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        '/api/v1/comms/chat/conversations',
        expect.objectContaining({
          initialMessage: 'When will my tech arrive?',
          senderType: 'CUSTOMER',
        })
      );
    });
  });

  it('disappears and stops asking once the API refuses chat', async () => {
    (axios.get as any).mockRejectedValue({ response: { status: 403 } });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CustomerChatWidget />
      </QueryClientProvider>
    );
    await waitFor(() => expect(screen.queryByTitle('Live Support Chat')).toBeNull());
    expect(axios.get).toHaveBeenCalledTimes(1);
  });
});
