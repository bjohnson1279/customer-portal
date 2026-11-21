import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import SurveyWidget from './SurveyWidget';

vi.mock('axios');

describe('SurveyWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows selecting an NPS score, adding comments, and submitting feedback', async () => {
    (axios.get as any).mockResolvedValueOnce({ data: { id: 'srv-1', response: null } });
    (axios.post as any).mockResolvedValueOnce({ data: { id: 'resp-1' } });

    render(<SurveyWidget surveyId="srv-1" />);

    await waitFor(() => {
      expect(screen.getByText(/How was your service/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: '9' }));
    fireEvent.change(screen.getByPlaceholderText(/Tell us about your experience/i), {
      target: { value: 'Very thorough technician!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Feedback/i }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith('/api/v1/surveys/srv-1/respond', {
        npsScore: 9,
        comments: 'Very thorough technician!',
      });
      expect(screen.getByText('Thank You!')).toBeInTheDocument();
    });
  });
});
