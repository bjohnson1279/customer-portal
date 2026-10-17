import {fetchCalendarPages} from './calendarPages';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import { Calendar as CalendarIcon, Clock, MapPin } from 'lucide-react';
import { useState,useCallback,useRef,useEffect } from 'react';

const MOCK_CUSTOMER_ID = '33333333-3333-3333-3333-333333333331';

export default function ServiceCalendar() {
  const [selectedEvent, setSelectedEvent] = useState<any>(null);

  const [isLoading,setLoading]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const active=useRef<AbortController>();
  useEffect(()=>()=>active.current?.abort(),[]);
  const load=useCallback((range:{startStr:string;endStr:string},success:(events:any[])=>void,failure:(error:Error)=>void)=>{
    active.current?.abort();const controller=new AbortController();active.current=controller;setLoading(true);setError(null);
    void fetchCalendarPages(range,{customer_id:MOCK_CUSTOMER_ID},controller.signal).then(events=>{if(!controller.signal.aborted)success(events);}).catch(error=>{
      if(!controller.signal.aborted){setError(error instanceof Error?error.message:'Failed to load calendar. Please try again.');failure(error);}
    }).finally(()=>{if(active.current===controller)setLoading(false);});
  },[]);

  const handleEventClick = (info: any) => {
    setSelectedEvent({
      title: info.event.title,
      start: info.event.start,
      end: info.event.end,
      extendedProps: info.event.extendedProps
    });
  };

  return (
    <div className="space-y-6 pb-16 sm:pb-0">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-100 rounded-lg text-blue-700">
            <CalendarIcon size={24} />
          </div>
          <h2 className="text-xl font-bold text-gray-800">My Service Calendar</h2>
        </div>

        {isLoading && <p role="status">Loading your schedule...</p>}
        {error && <p role="alert">{error}</p>}
          <div className="calendar-container">
            <FullCalendar
              plugins={[dayGridPlugin]}
              initialView="dayGridMonth"
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,dayGridWeek,dayGridDay'
              }}
              events={load}
              eventClick={handleEventClick}
              height="auto"
              eventTimeFormat={{
                hour: 'numeric',
                minute: '2-digit',
                meridiem: 'short'
              }}
            />
          </div>
      </div>

      {selectedEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setSelectedEvent(null)}>
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-gray-800 mb-4">{selectedEvent.title}</h3>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-2 text-gray-600">
                <Clock size={18} className="text-blue-500" />
                <span>
                  {new Date(selectedEvent.start).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                  {selectedEvent.end && ` - ${new Date(selectedEvent.end).toLocaleTimeString([], { timeStyle: 'short' })}`}
                </span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <MapPin size={18} className="text-blue-500" />
                <span>{selectedEvent.extendedProps.address || 'Service Location'}</span>
              </div>
              
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-500 mb-1">Status</p>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                  ${selectedEvent.extendedProps.status === 'completed' ? 'bg-green-100 text-green-800' : 
                    selectedEvent.extendedProps.status === 'in_progress' ? 'bg-amber-100 text-amber-800' : 
                    selectedEvent.extendedProps.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                    'bg-blue-100 text-blue-800'}`}>
                  {selectedEvent.extendedProps.status?.replace('_', ' ')}
                </span>
              </div>

              {selectedEvent.extendedProps.technicianName && (
                <div className="mt-2">
                  <p className="text-sm text-gray-500 mb-1">Technician</p>
                  <p className="text-sm font-medium text-gray-800">{selectedEvent.extendedProps.technicianName}</p>
                </div>
              )}
            </div>

            <button 
              onClick={() => setSelectedEvent(null)}
              className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium rounded-lg transition-colors"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
