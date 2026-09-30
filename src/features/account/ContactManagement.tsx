import { useState } from 'react';

export default function ContactManagement() {
  const [phones, setPhones] = useState([
    { id: '1', number: '+15550199', type: 'MOBILE', isPrimary: true, receivesSms: true }
  ]);
  const [emails, setEmails] = useState([
    { id: '1', address: 'customer@example.com', isPrimary: true }
  ]);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Contact Preferences</h1>
      <p className="text-gray-600 mb-8">Manage how you receive alerts, invoices, and service reminders.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Phone Numbers */}
        <div className="bg-white p-4 shadow rounded">
          <h2 className="text-xl font-semibold mb-4">Phone Numbers</h2>
          {phones.map(phone => (
            <div key={phone.id} className="border p-3 rounded mb-3">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold">{phone.number}</span>
                <span className="text-xs bg-gray-200 px-2 py-1 rounded">{phone.type}</span>
              </div>
              <div className="flex gap-4 text-sm">
                <label className="flex items-center gap-1">
                  <input type="radio" name="primaryPhone" defaultChecked={phone.isPrimary} />
                  Primary
                </label>
                <label className="flex items-center gap-1">
                  <input type="checkbox" defaultChecked={phone.receivesSms} />
                  Receive SMS Texts
                </label>
              </div>
            </div>
          ))}
          <button className="text-blue-600 font-medium text-sm hover:underline">+ Add Phone Number</button>
        </div>

        {/* Email Addresses */}
        <div className="bg-white p-4 shadow rounded">
          <h2 className="text-xl font-semibold mb-4">Email Addresses</h2>
          {emails.map(email => (
            <div key={email.id} className="border p-3 rounded mb-3">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold">{email.address}</span>
              </div>
              <div className="text-sm">
                <label className="flex items-center gap-1">
                  <input type="radio" name="primaryEmail" defaultChecked={email.isPrimary} />
                  Primary
                </label>
              </div>
            </div>
          ))}
          <button className="text-blue-600 font-medium text-sm hover:underline">+ Add Email Address</button>
        </div>
      </div>
    </div>
  );
}
