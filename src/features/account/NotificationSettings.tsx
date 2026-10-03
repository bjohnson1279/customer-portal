import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Bell, Smartphone, Mail, Phone, Moon, Save } from 'lucide-react';

export default function NotificationSettings() {
  const [preferences, setPreferences] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  // In a real app, you'd get the customerId from the auth context
  // Using a mock ID here to represent the logged-in customer
  const customerId = 'cust-123';
  const API_BASE = 'http://localhost:8002/api/v1';

  useEffect(() => {
    const fetchPrefs = async () => {
      try {
        setLoading(true);
        // Fallback mock if endpoint fails during dev
        let data = {
          smsEnabled: true,
          emailEnabled: true,
          voiceEnabled: false,
          pushEnabled: false,
          quietHoursStart: '22:00:00',
          quietHoursEnd: '08:00:00',
        };
        try {
          const res = await axios.get(`${API_BASE}/customers/${customerId}/preferences`);
          if (res.data) data = res.data;
        } catch (e) {
          console.warn('Using mock data for preferences', e);
        }
        setPreferences(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPrefs();
  }, [customerId]);

  const handleToggle = (key: string) => {
    setPreferences((prev: any) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await axios.put(`${API_BASE}/customers/${customerId}/preferences`, preferences);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save preferences', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !preferences) return <div className="p-8">Loading settings...</div>;

  const isOptedOut = !preferences.smsEnabled && !preferences.emailEnabled && !preferences.voiceEnabled && !preferences.pushEnabled;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
          <Bell className="text-blue-600" />
          Notification Preferences
        </h1>
        <p className="text-gray-500 mt-1">Manage how and when we communicate with you.</p>
      </div>

      {isOptedOut && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg flex items-start gap-3">
          <span className="text-xl">⚠️</span>
          <div>
            <p className="font-bold">You are fully opted out</p>
            <p className="text-sm">You will not receive any automated reminders, technician ETA alerts, or billing updates. We recommend enabling at least one channel.</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-100">
        
        {/* Channel Toggles */}
        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Communication Channels</h2>
          <div className="space-y-4">
            
            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-lg text-blue-600"><Smartphone size={20} /></div>
                <div>
                  <div className="font-medium text-gray-900">SMS Text Messages</div>
                  <div className="text-sm text-gray-500">Technician ETAs and immediate alerts</div>
                </div>
              </div>
              <div className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.smsEnabled ? 'bg-blue-600' : 'bg-gray-200'}`}>
                <input type="checkbox" className="sr-only" checked={preferences.smsEnabled} onChange={() => handleToggle('smsEnabled')} />
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.smsEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </div>
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-3">
                <div className="bg-purple-100 p-2 rounded-lg text-purple-600"><Mail size={20} /></div>
                <div>
                  <div className="font-medium text-gray-900">Email Updates</div>
                  <div className="text-sm text-gray-500">Invoices, service reports, and newsletters</div>
                </div>
              </div>
              <div className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.emailEnabled ? 'bg-purple-600' : 'bg-gray-200'}`}>
                <input type="checkbox" className="sr-only" checked={preferences.emailEnabled} onChange={() => handleToggle('emailEnabled')} />
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.emailEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </div>
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-3">
                <div className="bg-green-100 p-2 rounded-lg text-green-600"><Phone size={20} /></div>
                <div>
                  <div className="font-medium text-gray-900">Automated Voice Calls</div>
                  <div className="text-sm text-gray-500">Urgent scheduling changes only</div>
                </div>
              </div>
              <div className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.voiceEnabled ? 'bg-green-600' : 'bg-gray-200'}`}>
                <input type="checkbox" className="sr-only" checked={preferences.voiceEnabled} onChange={() => handleToggle('voiceEnabled')} />
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.voiceEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </div>
            </label>

          </div>
        </div>

        {/* Quiet Hours */}
        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Moon size={20} className="text-gray-400" /> Quiet Hours
          </h2>
          <p className="text-sm text-gray-500 mb-4">We won't send non-emergency alerts during these hours.</p>
          
          <div className="grid grid-cols-2 gap-4 max-w-sm">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Start Time</label>
              <input 
                type="time" 
                className="w-full border-gray-300 rounded-lg shadow-sm sm:text-sm" 
                value={preferences.quietHoursStart ? preferences.quietHoursStart.substring(0,5) : '22:00'}
                onChange={(e) => setPreferences({ ...preferences, quietHoursStart: `${e.target.value}:00` })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">End Time</label>
              <input 
                type="time" 
                className="w-full border-gray-300 rounded-lg shadow-sm sm:text-sm" 
                value={preferences.quietHoursEnd ? preferences.quietHoursEnd.substring(0,5) : '08:00'}
                onChange={(e) => setPreferences({ ...preferences, quietHoursEnd: `${e.target.value}:00` })}
              />
            </div>
          </div>
        </div>

      </div>

      <div className="flex justify-end items-center gap-4">
        {success && <span className="text-green-600 text-sm font-medium">Settings saved!</span>}
        <button 
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg transition-colors shadow-sm disabled:opacity-50"
        >
          <Save size={18} />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>

    </div>
  );
}
