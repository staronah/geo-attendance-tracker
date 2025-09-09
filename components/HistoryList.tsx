import React from 'react';
import { AttendanceRecord } from '../types';
import { Icon } from './Icon';

interface HistoryListProps {
  records: AttendanceRecord[];
}

export const HistoryList: React.FC<HistoryListProps> = ({ records }) => {
  if (records.length === 0) {
    return null;
  }

  return (
    <div className="w-full max-w-md mx-auto bg-gray-800 rounded-2xl shadow-lg p-6 mt-6">
       <div className="flex items-center space-x-2 mb-4">
        <Icon name="history" className="w-6 h-6 text-cyan-400"/>
        <h3 className="text-xl font-bold text-white">History</h3>
      </div>
      <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
        {records.slice().reverse().map(record => {
           const iconBg = record.isValid ? 'bg-green-500/20' : 'bg-yellow-500/20';
           const iconColor = record.isValid ? 'text-green-400' : 'text-yellow-400';
           const iconName = record.isValid ? 'check' : 'warning';
           
           return (
             <div key={record.id} className="flex items-center justify-between bg-gray-700/50 p-3 rounded-lg">
                <div className="flex items-center space-x-3">
                    <div
                      className={`p-1.5 rounded-full ${iconBg} ${iconColor}`}
                      title={!record.isValid ? "Clocked in over 200m away from the host location." : "Clock-in valid"}
                    >
                        <Icon name={iconName} className="w-4 h-4"/>
                    </div>
                    <div>
                        <p className="font-semibold text-white">Clock In</p>
                        <p className="text-xs text-gray-400">{new Date(record.timestamp).toLocaleString()}</p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-xs text-gray-400">IP: {record.ipAddress}</p>
                     <p className="text-xs text-gray-400">Lat/Lon: {record.location.lat.toFixed(2)}, {record.location.lon.toFixed(2)}</p>
                </div>
             </div>
           )
        })}
      </div>
    </div>
  );
};
