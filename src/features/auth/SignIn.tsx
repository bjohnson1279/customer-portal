import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { saveToken } from '../../auth';

const linkToken = () => new URLSearchParams(window.location.hash.slice(1)).get('token');
const RETURN_KEY = 'portal_return_to';

export default function SignIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [token, setToken] = useState(linkToken);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLink = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await axios.post('/api/v1/auth/customer/request-link', { email });
      setSent(true);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'We could not send the link. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  // A click, not page load, uses up the link: mail scanners open links on their own.
  const finishSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      const { data } = await axios.post('/api/v1/auth/customer/verify', { token });
      saveToken(data.token);
      queryClient.clear();
      const returnTo = localStorage.getItem(RETURN_KEY);
      localStorage.removeItem(RETURN_KEY);
      navigate(returnTo || '/', { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.error || 'We could not sign you in. Please try again.');
      if (err?.response?.status === 401) {
        window.history.replaceState(null, '', '/sign-in');
        setToken(null);
      }
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <main className="w-full max-w-md bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <p className="text-xl font-bold text-blue-600 mb-6">Service Portal</p>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Sign in</h1>
        {error && <p role="alert" className="my-4 text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg">{error}</p>}
        {token ? (
          <button onClick={finishSignIn} disabled={busy} className="w-full bg-blue-600 text-white font-medium p-3 rounded-lg mt-4 hover:bg-blue-700 disabled:opacity-70">
            {busy ? 'Signing in...' : 'Continue to my account'}
          </button>
        ) : sent ? (
          <>
            <p role="status" className="text-gray-600">If {email.trim()} has an account, a sign-in link is on its way. It expires in 15 minutes.</p>
            <button onClick={() => setSent(false)} className="mt-4 text-blue-700 underline text-sm">Use a different email or send another link</button>
          </>
        ) : (
          <form onSubmit={requestLink}>
            <p className="text-gray-600 mb-4">Enter your email and we will send you a link to sign in.</p>
            <label htmlFor="sign-in-email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input id="sign-in-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
            <button type="submit" disabled={busy} className="w-full bg-blue-600 text-white font-medium p-3 rounded-lg mt-4 hover:bg-blue-700 disabled:opacity-70">
              {busy ? 'Sending...' : 'Email me a link'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

/** Remembers the page a signed-out customer asked for, such as an agreement to sign, until they are back from their email. */
export const rememberReturnTo = (path: string) => localStorage.setItem(RETURN_KEY, path);
