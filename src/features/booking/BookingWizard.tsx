import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, Clock, MapPin, CheckCircle, ChevronRight } from 'lucide-react';

export default function BookingWizard() {
  const [step, setStep] = useState(1);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<{time: string, available: boolean}[]>([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Mock customer context
  const tenantId = '11111111-1111-1111-1111-111111111111';
  const customerId = 'cust-123';
  const propertyId = 'prop-123';
  
  const API_BASE = 'http://localhost:8002/api/v1';

  // Get tomorrow's date formatted as YYYY-MM-DD
  useEffect(() => {
    const tmrw = new Date();
    tmrw.setDate(tmrw.getDate() + 1);
    setDate(tmrw.toISOString().split('T')[0]);
  }, []);

  useEffect(() => {
    if (!date) return;
    const fetchSlots = async () => {
      try {
        const res = await axios.get(`${API_BASE}/booking/slots?date=${date}`);
        setSlots(res.data);
      } catch (err) {
        setSlots([
          { time: '08:00', available: true },
          { time: '10:00', available: true },
          { time: '12:00', available: false },
          { time: '14:00', available: true },
        ]);
      }
    };
    fetchSlots();
  }, [date]);

  const handleBook = async () => {
    try {
      setLoading(true);
      await axios.post(`${API_BASE}/booking`, {
        tenantId, customerId, propertyId, date, time: selectedTime
      });
      setStep(3);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (time24: string) => {
    const [h, m] = time24.split(':');
    const hr = parseInt(h, 10);
    return `${hr > 12 ? hr - 12 : hr}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
  };

  if (step === 3) {
    return (
      <div className="max-w-lg mx-auto text-center p-12 bg-white rounded-2xl shadow-sm border border-gray-200">
        <CheckCircle size={64} className="mx-auto text-green-500 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h2>
        <p className="text-gray-500 mb-6">Your service has been scheduled for {date} at {formatTime(selectedTime)}.</p>
        <button onClick={() => window.location.reload()} className="text-blue-600 font-medium hover:underline">
          Book another service
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="bg-blue-600 p-6 text-white">
        <h2 className="text-xl font-bold">Book a Service</h2>
        <p className="text-blue-100 text-sm mt-1">Select a time that works best for you.</p>
      </div>
      
      <div className="p-6 space-y-8">
        
        {/* Date Selection */}
        <div>
          <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-3">
            <Calendar size={18} className="text-blue-600"/> 1. Select Date
          </h3>
          <input 
            type="date" 
            value={date}
            onChange={(e) => { setDate(e.target.value); setSelectedTime(''); }}
            className="w-full max-w-sm border-gray-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500"
            min={new Date().toISOString().split('T')[0]}
          />
        </div>

        {/* Time Selection */}
        <div className={!date ? 'opacity-50 pointer-events-none' : ''}>
          <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-3">
            <Clock size={18} className="text-blue-600"/> 2. Select Time
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {slots.map(slot => (
              <button
                key={slot.time}
                disabled={!slot.available}
                onClick={() => setSelectedTime(slot.time)}
                className={`py-3 px-4 rounded-lg font-medium text-sm transition-all border ${
                  !slot.available ? 'bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed' :
                  selectedTime === slot.time ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-105' :
                  'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                }`}
              >
                {formatTime(slot.time)}
              </button>
            ))}
          </div>
        </div>

        {/* Property Confirm */}
        <div>
          <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-3">
            <MapPin size={18} className="text-blue-600"/> 3. Service Location
          </h3>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <p className="font-medium text-gray-900">123 Main St</p>
            <p className="text-sm text-gray-500">Suite 400, Cityville, CA 90210</p>
          </div>
        </div>

        <button
          onClick={handleBook}
          disabled={!date || !selectedTime || loading}
          className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50"
        >
          {loading ? 'Confirming...' : 'Confirm Booking'} <ChevronRight size={18} />
        </button>

      </div>
    </div>
  );
}
