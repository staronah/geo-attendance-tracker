import React, { useState, useEffect, useCallback } from 'react';
import { AdminStatus, AttendanceRecord } from '../types';
import { firebaseService } from '../services/firebaseService';
import { locationService } from '../services/locationService';
import { calculateDistance } from '../utils/geolocation';
import { Spinner } from './Spinner';
import { Icon } from './Icon';

const getTodayDateString = () => new Date().toISOString().split('T')[0];

export const AdminPage: React.FC = () => {
    const [status, setStatus] = useState<AdminStatus | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    const [selectedDate, setSelectedDate] = useState(getTodayDateString());
    const [dailyLogs, setDailyLogs] = useState<AttendanceRecord[]>([]);
    const [isLogsLoading, setIsLogsLoading] = useState(false);

    const fetchAdminStatus = useCallback(async () => {
        setIsLoading(true);
        try {
            const adminStatus = await firebaseService.getAdminStatus();
            setStatus(adminStatus);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch status.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAdminStatus();
    }, [fetchAdminStatus]);
    
    useEffect(() => {
        const fetchLogs = async () => {
            if (!selectedDate) return;
            setIsLogsLoading(true);
            try {
                const logs = await firebaseService.getLogsForDate(selectedDate);
                setDailyLogs(logs);
            } catch (err) {
                 setError(err instanceof Error ? err.message : 'Failed to fetch logs.');
            } finally {
                setIsLogsLoading(false);
            }
        };
        fetchLogs();
    }, [selectedDate]);

    const handleToggleCheckin = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const today = getTodayDateString();
            const isOpening = !status || !status.isOpen || status.date !== today;
            
            if (isOpening) {
                const hostLocation = await locationService.getCurrentPosition();
                const newStatus: AdminStatus = { isOpen: true, date: today, hostLocation };
                await firebaseService.setAdminStatus(newStatus);
                setStatus(newStatus);
            } else {
                const newStatus: AdminStatus = { ...status, isOpen: false };
                await firebaseService.setAdminStatus(newStatus);
                setStatus(newStatus);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const isCheckinOpenForToday = !!status && status.isOpen && status.date === getTodayDateString();
    
    return (
      <div className="min-h-screen bg-gray-900 text-white font-sans flex flex-col items-center p-4">
        <header className="w-full max-w-4xl flex justify-between items-center py-6 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-cyan-400">Admin Dashboard</h1>
        </header>

        <main className="w-full max-w-4xl flex-grow flex flex-col items-center space-y-6">
            {error && (
                <div className="w-full bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg" role="alert">
                  <strong className="font-bold">Error: </strong>
                  <span className="block sm:inline">{error}</span>
                </div>
            )}
            
            {/* Control Panel */}
            <div className="w-full bg-gray-800 rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-white mb-4">Daily Check-in Control</h2>
                 <button
                    onClick={handleToggleCheckin}
                    disabled={isLoading}
                    className={`w-full flex items-center justify-center font-bold py-3 px-4 rounded-lg transition-colors duration-200 disabled:bg-gray-600 ${
                        isCheckinOpenForToday
                        ? 'bg-red-600 hover:bg-red-700'
                        : 'bg-green-600 hover:bg-green-700'
                    }`}
                    >
                    {isLoading ? <Spinner /> : isCheckinOpenForToday ? 'Close Check-in for Today' : 'Open Check-in for Today'}
                </button>
                {status?.hostLocation && isCheckinOpenForToday && (
                     <p className="text-xs text-center text-gray-400 mt-2">
                        Host location set at Lat: {status.hostLocation.lat.toFixed(4)}, Lon: {status.hostLocation.lon.toFixed(4)}
                    </p>
                )}
            </div>

            {/* Attendance Viewer */}
            <div className="w-full bg-gray-800 rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-white mb-4">Attendance Logs</h2>
                <div className="flex items-center space-x-4 mb-4">
                    <label htmlFor="date-picker" className="font-semibold text-gray-300">Select Date:</label>
                    <input
                        type="date"
                        id="date-picker"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    />
                </div>
                
                {isLogsLoading ? (
                    <div className="flex justify-center py-8"><Spinner /></div>
                ) : dailyLogs.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">No check-ins recorded for {selectedDate}.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm text-left text-gray-300">
                             <thead className="text-xs text-cyan-400 uppercase bg-gray-700/50">
                                <tr>
                                    <th scope="col" className="px-4 py-3">Status</th>
                                    <th scope="col" className="px-4 py-3">Full Name</th>
                                    <th scope="col" className="px-4 py-3">State Code</th>
                                    <th scope="col" className="px-4 py-3">Time</th>
                                    <th scope="col" className="px-4 py-3">IP Address</th>
                                    <th scope="col" className="px-4 py-3">Distance (km)</th>
                                </tr>
                             </thead>
                             <tbody>
                                {dailyLogs.map(log => {
                                    const hostLocForLogDate = status?.date === selectedDate ? status.hostLocation : null;
                                    const distance = hostLocForLogDate ? calculateDistance(log.location, hostLocForLogDate).toFixed(3) : 'N/A';
                                    return (
                                        <tr key={log.id} className="border-b border-gray-700 hover:bg-gray-700/30">
                                            <td className="px-4 py-3">
                                                <div
                                                    className={`p-1.5 rounded-full inline-block ${log.isValid ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}
                                                    title={log.isValid ? 'Valid' : 'Invalid (>0.2km)'}
                                                >
                                                    <Icon name={log.isValid ? 'check' : 'warning'} className="w-4 h-4" />
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 font-medium text-white">{log.fullName}</td>
                                            <td className="px-4 py-3">{log.stateCode}</td>
                                            <td className="px-4 py-3">{new Date(log.timestamp).toLocaleTimeString()}</td>
                                            <td className="px-4 py-3">{log.ipAddress}</td>
                                            <td className="px-4 py-3 font-mono">{distance}</td>
                                        </tr>
                                    )
                                })}
                             </tbody>
                        </table>
                    </div>
                )}
            </div>
        </main>
      </div>
    );
};
