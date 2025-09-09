import React from 'react';
import { AttendanceRecord, UserProfile } from '../types';
import { Icon } from './Icon';

interface AttendanceCardProps {
  lastRecord: AttendanceRecord | null;
  userProfile: UserProfile;
}

const DetailRow: React.FC<{ icon: 'user' | 'ip' | 'location' | 'time'; label: string; value: string }> = ({ icon, label, value }) => (
    <div className="flex items-center space-x-3 text-sm">
        <Icon name={icon} className="w-5 h-5 text-cyan-400" />
        <span className="font-semibold text-gray-400 w-24">{label}:</span>
        <span className="text-gray-200 break-all">{value}</span>
    </div>
);


export const AttendanceCard: React.FC<AttendanceCardProps> = ({ lastRecord, userProfile }) => {
  const hasClockedInToday = !!lastRecord && new Date(lastRecord.timestamp).toDateString() === new Date().toDateString();
  const statusText = hasClockedInToday ? 'Clocked In Today' : 'Ready to Clock In';
  const statusColor = hasClockedInToday ? 'text-green-400' : 'text-yellow-400';

  return (
    <div className="w-full max-w-md mx-auto bg-gray-800 rounded-2xl shadow-lg p-6 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-white truncate">{userProfile.fullName}</h2>
        <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${hasClockedInToday ? 'bg-green-500/20' : 'bg-yellow-500/20'}`}>
          <div className={`w-2 h-2 rounded-full ${hasClockedInToday ? 'bg-green-400' : 'bg-yellow-400'}`}></div>
          <span className={`font-semibold text-sm ${statusColor}`}>{statusText}</span>
        </div>
      </div>

      {lastRecord ? (
         <div className="space-y-3 pt-4 border-t border-gray-700">
            <DetailRow
              icon="time"
              label={'Clocked In At'}
              value={new Date(lastRecord.timestamp).toLocaleString()}
            />
            <DetailRow
              icon="user"
              label="Device ID"
              value={lastRecord.deviceId.substring(0, 13) + '...'}
            />
            <DetailRow
              icon="ip"
              label="IP Address"
              value={lastRecord.ipAddress}
            />
            <DetailRow
              icon="location"
              label="Location"
              value={`${lastRecord.location.lat.toFixed(4)}, ${lastRecord.location.lon.toFixed(4)}`}
            />
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500 italic">
          Ready to clock in.
        </div>
      )}
    </div>
  );
};