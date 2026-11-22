import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import Layout from './Layout';

vi.mock('../../features/chat/CustomerChatWidget', () => ({
  default: () => <div data-testid="chat-widget" />,
}));

describe('Customer Portal Layout', () => {
  it('renders header navigation links, children, and chat widget', () => {
    render(
      <MemoryRouter initialEntries={['/invoices']}>
        <Layout>
          <div data-testid="portal-body">Billing Content</div>
        </Layout>
      </MemoryRouter>
    );

    expect(screen.getByText('Service Portal')).toBeInTheDocument();
    expect(screen.getByTestId('portal-body')).toBeInTheDocument();
    expect(screen.getByTestId('chat-widget')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Billing' })).toHaveAttribute('href', '/invoices');
    expect(screen.getByRole('link', { name: 'Notifications' })).toHaveAttribute('href', '/notifications');
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });
});
