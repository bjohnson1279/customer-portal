import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import SignIn, { rememberReturnTo } from './SignIn';

vi.mock('axios', () => ({ default: { post: vi.fn() } }));

const show = () => render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={['/sign-in']}>
      <Routes>
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/" element={<div>Home</div>} />
        <Route path="/agreements/a1/sign" element={<div>Agreement a1</div>} />
      </Routes>
    </MemoryRouter>
  </QueryClientProvider>
);

describe('SignIn', () => {
  beforeEach(() => {
    vi.mocked(axios.post).mockReset();
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState(null, '', '/sign-in');
  });

  it('requests a link, shows failures, and can send another', async () => {
    vi.mocked(axios.post)
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce({ response: { data: { error: 'Sign-in is not configured' } } })
      .mockResolvedValueOnce({ data: {} } as any);
    show();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'pat@example.com' } });
    const send = () => fireEvent.click(screen.getByRole('button', { name: /Email me a link/ }));
    send();
    expect(await screen.findByText(/could not send the link/)).toBeInTheDocument();
    send();
    expect(await screen.findByText('Sign-in is not configured')).toBeInTheDocument();
    send();
    expect(await screen.findByRole('status')).toHaveTextContent('pat@example.com');
    expect(axios.post).toHaveBeenLastCalledWith('/api/v1/auth/customer/request-link', { email: 'pat@example.com' });
    fireEvent.click(screen.getByRole('button', { name: /another link/ }));
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('uses the link only on click, then returns to the remembered page', async () => {
    window.history.replaceState(null, '', '/sign-in#token=abc');
    rememberReturnTo('/agreements/a1/sign');
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { token: 'session' } } as any);
    show();
    expect(axios.post).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Continue to my account/ }));
    expect(await screen.findByText('Agreement a1')).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledWith('/api/v1/auth/customer/verify', { token: 'abc' });
    expect(sessionStorage.getItem('crm_access_token')).toBe('session');
    expect(localStorage.getItem('portal_return_to')).toBeNull();
  });

  it('keeps the link after a network failure and drops it once refused', async () => {
    window.history.replaceState(null, '', '/sign-in#token=abc');
    vi.mocked(axios.post)
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce({ response: { status: 401, data: { error: 'This sign-in link has expired or was already used' } } });
    show();
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }));
    expect(await screen.findByText(/could not sign you in/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }));
    expect(await screen.findByText(/already used/)).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(window.location.hash).toBe('');
  });
});
