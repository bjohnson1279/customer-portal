import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

const BOOKING_DAYS_AHEAD = 90;
const VISIT_MINUTES = 120;

interface Slot { time: string; available: boolean }

const pad = (n: number) => String(n).padStart(2, '0');

/** A date input value, `days` from today. */
function dayFromToday(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function clock(minutes: number) {
  const hour = Math.floor(minutes / 60) % 24;
  return `${hour % 12 || 12}:${pad(minutes % 60)} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** "08:00" as "8:00 AM to 10:00 AM". These are the office's local times, so no time zone conversion. */
export function formatWindow(time: string, length = VISIT_MINUTES) {
  const [hour, minute] = time.split(':').map(Number);
  const start = hour * 60 + minute;
  return `${clock(start)} to ${clock(start + length)}`;
}

export function formatDay(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

export const field = 'w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500';
export const label = 'block text-sm font-medium text-gray-700 mb-1';

interface Props {
  date: string;
  time: string;
  onDate: (date: string) => void;
  onTime: (time: string) => void;
  /** The visit being moved, so that it does not block its own new time. */
  jobId?: string;
  /** The visit's length in minutes. */
  length?: number;
}

/** A date, then the times that are open on it. */
export default function VisitTimePicker({ date, time, onDate, onTime, jobId, length }: Props) {
  const slots = useQuery<Slot[]>({
    queryKey: ['booking-slots', date, jobId],
    queryFn: async () => (await axios.get('/api/v1/booking/slots', { params: { date, jobId } })).data,
    enabled: Boolean(date),
    staleTime: 0,
  });
  const open = (slots.data ?? []).filter(slot => slot.available);

  return (
    <>
      <div>
        <label htmlFor="booking-date" className={label}>Date</label>
        <input
          id="booking-date"
          type="date"
          value={date}
          min={dayFromToday(1)}
          max={dayFromToday(BOOKING_DAYS_AHEAD)}
          onChange={e => onDate(e.target.value)}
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
                  <input type="radio" name="booking-time" value={slot.time} checked={time === slot.time} onChange={() => onTime(slot.time)} className="sr-only" />
                  {formatWindow(slot.time, length)}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      )}
    </>
  );
}
