import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, render as renderBare, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { saveToken, signOut } from './auth';

const render = (ui: React.ReactElement) => renderBare(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

vi.mock('./components/layout/Layout', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div data-testid="layout">{children}</div>,
}));
vi.mock('./features/account/Dashboard', () => ({
  default: () => <div>Customer Dashboard Mock</div>,
}));
vi.mock('./features/billing/PaymentMethod', () => ({
  PaymentMethod: () => <div>PaymentMethod Mock</div>,
}));
vi.mock('./features/account/SurveyWidget', () => ({
  default: ({ surveyId }: { surveyId: string }) => <div>Survey {surveyId}</div>,
}));

class MockEventSource {
  static instances: MockEventSource[] = [];
  listeners: Record<string, ((e: MessageEvent) => void)[]> = {};
  close = vi.fn();
  constructor(public url: string) {
    MockEventSource.instances.push(this);
  }
  addEventListener(type: string, fn: (e: MessageEvent) => void) {
    (this.listeners[type] ||= []).push(fn);
  }
  emit(type: string, data: string) {
    for (const fn of this.listeners[type] || []) fn({ data } as MessageEvent);
  }
}

describe('Customer Portal App', () => {
  beforeEach(() => {
    MockEventSource.instances = [];
    vi.stubGlobal('EventSource', MockEventSource);
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    window.history.pushState({}, '', '/');
    localStorage.clear();
    saveToken('session');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders dashboard, subscribes to tech_updated SSE events, and cleans up', () => {
    const { unmount } = render(<App />);
    expect(screen.getByText('Customer Dashboard Mock')).toBeTruthy();
    expect(MockEventSource.instances).toHaveLength(1);

    MockEventSource.instances[0].emit('tech_updated', JSON.stringify({ status: 'en_route' }));
    expect(window.alert).toHaveBeenCalledWith('Your technician is en route!');

    unmount();
    expect(MockEventSource.instances[0].close).toHaveBeenCalledTimes(1);
  });

  it('renders /invoices and /surveys/:id routes', () => {
    window.history.pushState({}, '', '/invoices');
    const { unmount } = render(<App />);
    expect(screen.getByText('Invoices & Payment Methods')).toBeTruthy();
    expect(screen.getByText('PaymentMethod Mock')).toBeTruthy();
    unmount();

    window.history.pushState({}, '', '/surveys/s-99');
    render(<App />);
    expect(screen.getByText('Survey s-99')).toBeTruthy();
  });

  it('sends signed-out customers to sign in and remembers the page they asked for', () => {
    window.history.pushState({}, '', '/invoices');
    render(<App />);
    act(() => signOut());
    expect(window.location.pathname).toBe('/sign-in');
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.queryByText('Invoices & Payment Methods')).toBeNull();
    expect(localStorage.getItem('portal_return_to')).toBe('/invoices');
  });
});
