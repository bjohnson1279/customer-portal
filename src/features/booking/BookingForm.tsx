import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { CheckCircle, Clock } from 'lucide-react';
import { useAccount } from '../account/useAccount';

const API_BASE = '/api/v1';
const BOOKING_DAYS_AHEAD = 90;
const VISIT_HOURS = 2;

interface Slot { time: string; available: boolean }

const pad = (n: number) => String(n).padStart(2, '0');

/** A date input value, `days` from today. */
function dayFromToday(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function clock(hour: number, minute: string) {
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** "08:00" as "8:00 AM to 10:00 AM". These are the office's local times, so no time zone conversion. */
export function formatWindow(time: string) {
  const [hour, minute] = time.split(':');
  return `${clock(Number(hour), minute)} to ${clock(Number(hour) + VISIT_HOURS, minute)}`;
}

function formatDay(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

const field = 'w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500';
const label = 'block text-sm font-medium text-gray-700 mb-1';

export default function BookingForm() {
  const queryClient = useQueryClient();
  const [chosenProperty, setChosenProperty] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');

  const { data: customer, isLoading, isError } = useAccount();
  const properties: any[] = customer?.properties ?? [];
  const propertyId = chosenProperty || properties[0]?.id || '';

  const slots = useQuery<Slot[]>({
    queryKey: ['booking-slots', date],
    queryFn: async () => (await axios.get(`${API_BASE}/booking/slots`, { params: { date } })).data,
    enabled: Boolean(date),
    staleTime: 0,
  });
  const open = (slots.data ?? []).filter(slot => slot.available);

  const booking = useMutation({
    mutationFn: async () => (await axios.post(`${API_BASE}/booking`, { propertyId, date, time, notes })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['account'] }),
    onError: () => {
      // The time may have just been taken, so show what is open now.
      setTime('');
      void queryClient.invalidateQueries({ queryKey: ['booking-slots', date] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    booking.mutate();
  };

  if (booking.isSuccess) {
    const confirmed = booking.data.status === 'scheduled';
    const Icon = confirmed ? CheckCircle : Clock;
    return (
      <div role="status" className="max-w-lg mx-auto text-center p-8 bg-white rounded-xl shadow-sm border border-gray-100">
        <Icon size={48} className={`mx-auto mb-4 ${confirmed ? 'text-green-600' : 'text-blue-600'}`} />
        <h2 className="text-2xl font-bold text-gray-800">{confirmed ? 'Your visit is booked' : 'Request sent'}</h2>
        <p className="text-gray-600 mt-2">{formatDay(date)}, {formatWindow(time)}</p>
        <p className="text-gray-600">{properties.find(p => p.id === propertyId)?.address}</p>
        {!confirmed && (
          <p className="text-gray-600 mt-4">We hold this time while our office confirms it. Your home page shows when it is confirmed.</p>
        )}
        <Link to="/" className="inline-block mt-6 bg-blue-600 text-white font-medium px-5 py-3 rounded-lg shadow hover:bg-blue-700">Back to home</Link>
      </div>
    );
  }

  if (isLoading) return <div className="p-8 text-center text-gray-500">Loading your account...</div>;
  if (isError) return <p role="alert" className="p-8 text-center text-red-700">We could not load your account. Please refresh the page.</p>;
  if (!properties.length) {
    return <p className="p-8 text-center text-gray-600">Your account has no service address yet. Please contact us to add one, then book here.</p>;
  }

  return (
    <div className="max-w-lg mx-auto pb-16 sm:pb-0">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Book a Service</h2>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-5">
        <div>
          <label htmlFor="booking-address" className={label}>Service address</label>
          <select id="booking-address" value={propertyId} onChange={e => setChosenProperty(e.target.value)} className={`${field} bg-gray-50`} required>
            {properties.map(p => (
              <option key={p.id} value={p.id}>{[p.address, p.city].filter(Boolean).join(', ')}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="booking-date" className={label}>Date</label>
          <input
            id="booking-date"
            type="date"
            value={date}
            min={dayFromToday(1)}
            max={dayFromToday(BOOKING_DAYS_AHEAD)}
            onChange={e => { setDate(e.target.value); setTime(''); booking.reset(); }}
            className={field}
            required
          />
        </div>

        {date && (
          <fieldset>
            <legend className={label}>Time</legend>
            {slots.isPending && <p className="text-sm text-gray-500">Checking open times...</p>}
            {slots.isError && <p role="alert" className="text-sm text-red-700">We could not load the open times. Please try another date or refresh the page.</p>}
            {slots.isSuccess && open.length === 0 && (
              <p className="text-sm text-gray-600">Nothing is open on {formatDay(date)}. Please try another day.</p>
            )}
            {open.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {open.map(slot => (
                  <label
                    key={slot.time}
                    className={`py-3 px-4 rounded-lg text-sm font-medium border text-center cursor-pointer focus-within:ring-2 focus-within:ring-blue-500 ${
                      time === slot.time ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                    }`}
                  >
                    <input type="radio" name="booking-time" value={slot.time} checked={time === slot.time} onChange={() => setTime(slot.time)} className="sr-only" />
                    {formatWindow(slot.time)}
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}

        <div>
          <label htmlFor="booking-notes" className={label}>What do you need help with? (Optional)</label>
          <textarea
            id="booking-notes"
            rows={4}
            maxLength={1000}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Describe the pest issue or service request..."
            className={field}
          />
        </div>

        {booking.isError && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg">
            {(booking.error as any)?.response?.data?.error || 'We could not book this online. Please try again or contact us.'}
          </p>
        )}

        <button
          type="submit"
          disabled={!date || !time || booking.isPending}
          className="w-full bg-blue-600 text-white font-medium p-3 rounded-lg shadow mt-4 hover:bg-blue-700 disabled:opacity-60 transition-colors"
        >
          {booking.isPending ? 'Booking...' : 'Book this visit'}
        </button>
      </form>
    </div>
  );
}
