import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import ContactManagement from './ContactManagement';

describe('ContactManagement', () => {
  it('renders phone numbers and email addresses preferences', () => {
    render(<ContactManagement />);

    expect(screen.getByText('Contact Preferences')).toBeInTheDocument();
    expect(screen.getByText('+15550199')).toBeInTheDocument();
    expect(screen.getByText('customer@example.com')).toBeInTheDocument();
    expect(screen.getByText('Receive SMS Texts')).toBeInTheDocument();
  });
});
