import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Star, Send, CheckCircle } from 'lucide-react';

interface SurveyWidgetProps {
  surveyId: string;
}

export default function SurveyWidget({ surveyId }: SurveyWidgetProps) {
  const [survey, setSurvey] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState<number | null>(null);
  const [hoveredScore, setHoveredScore] = useState<number | null>(null);
  const [comments, setComments] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const API_BASE = 'http://localhost:8002/api/v1';

  useEffect(() => {
    const fetchSurvey = async () => {
      try {
        const res = await axios.get(`${API_BASE}/surveys/${surveyId}`);
        setSurvey(res.data);
        if (res.data.response) setSubmitted(true);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSurvey();
  }, [surveyId]);

  const handleSubmit = async () => {
    if (score === null) return;
    try {
      setSubmitting(true);
      await axios.post(`${API_BASE}/surveys/${surveyId}/respond`, { npsScore: score, comments });
      setSubmitted(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-gray-500">Loading survey...</div>;

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto text-center p-12 bg-white rounded-2xl shadow-sm border border-gray-200">
        <CheckCircle size={64} className="mx-auto text-green-500 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h2>
        <p className="text-gray-500">Your feedback helps us improve our service.</p>
      </div>
    );
  }

  const getScoreLabel = (s: number) => {
    if (s <= 2) return 'Very Unsatisfied';
    if (s <= 4) return 'Unsatisfied';
    if (s <= 6) return 'Neutral';
    if (s <= 8) return 'Satisfied';
    return 'Very Satisfied';
  };

  const getScoreColor = (s: number) => {
    if (s <= 4) return 'bg-red-500 border-red-600';
    if (s <= 6) return 'bg-yellow-500 border-yellow-600';
    if (s <= 8) return 'bg-blue-500 border-blue-600';
    return 'bg-green-500 border-green-600';
  };

  const displayScore = hoveredScore ?? score;

  return (
    <div className="max-w-lg mx-auto p-8 bg-white rounded-2xl shadow-sm border border-gray-200">
      <div className="text-center mb-8">
        <Star size={40} className="mx-auto text-yellow-500 mb-3" />
        <h2 className="text-2xl font-bold text-gray-900">How was your service?</h2>
        <p className="text-gray-500 mt-1">Your feedback helps us serve you better</p>
      </div>

      {/* Score Selector */}
      <div className="mb-6">
        <div className="flex justify-between gap-1">
          {Array.from({ length: 11 }, (_, i) => (
            <button
              key={i}
              onClick={() => setScore(i)}
              onMouseEnter={() => setHoveredScore(i)}
              onMouseLeave={() => setHoveredScore(null)}
              className={`w-10 h-10 rounded-lg border-2 font-bold text-sm transition-all ${
                score === i
                  ? `${getScoreColor(i)} text-white scale-110 shadow-md`
                  : hoveredScore !== null && i <= hoveredScore
                    ? 'bg-gray-100 border-gray-300 text-gray-700'
                    : 'bg-white border-gray-200 text-gray-500 hover:border-gray-400'
              }`}
            >
              {i}
            </button>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs text-gray-400">
          <span>Not at all likely</span>
          <span>Extremely likely</span>
        </div>
        {displayScore !== null && (
          <div className="text-center mt-3">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              displayScore <= 6 ? 'bg-red-50 text-red-700' :
              displayScore <= 8 ? 'bg-yellow-50 text-yellow-700' :
              'bg-green-50 text-green-700'
            }`}>
              {getScoreLabel(displayScore)}
            </span>
          </div>
        )}
      </div>

      {/* Comments */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Any additional comments?</label>
        <textarea
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          rows={3}
          className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Tell us about your experience..."
        />
      </div>

      <button
        onClick={handleSubmit}
        disabled={score === null || submitting}
        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Send size={18} />
        {submitting ? 'Submitting...' : 'Submit Feedback'}
      </button>
    </div>
  );
}
