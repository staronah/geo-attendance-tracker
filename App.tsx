import React, { useState } from 'react';
import { useAttendance } from './hooks/useAttendance';
import { AttendanceCard } from './components/AttendanceCard';
import { HistoryList } from './components/HistoryList';
import { Spinner } from './components/Spinner';
import { Icon } from './components/Icon';
import { UserProfile } from './types';
import { DeviceDataReview } from './components/DeviceDataReview';
import { Modal } from './components/Modal';
import { AdminPage } from './components/AdminPage';

const ProfileSetup: React.FC<{
  onRegister: (profile: UserProfile) => Promise<void>;
  onAdminLogin: () => void;
  isLoading: boolean;
}> = ({ onRegister, onAdminLogin, isLoading }) => {
  const [fullName, setFullName] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [error, setError] = useState('');
  const [modalMessage, setModalMessage] = useState<string | null>(null);

  const handleStateCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setStateCode(e.target.value.toUpperCase().replace(/[^A-Z0-9/]/g, ''));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setModalMessage(null);

    // Admin login check
    if (fullName.trim().toLowerCase() === 'admin' && stateCode.trim().toLowerCase() === 'admin') {
      onAdminLogin();
      return;
    }

    if (!stateCode.trim() || !fullName.trim()) {
      setError('Full Name and State Code are required.');
      return;
    }
    
    try {
      await onRegister({ fullName: fullName.trim(), stateCode: stateCode.trim() });
    } catch (err) {
       if (err instanceof Error) {
        if (err.message.includes('contact your CDS Officer')) {
            setModalMessage(err.message);
        } else {
            setError(err.message);
        }
      } else {
        setError('An unknown error occurred.');
      }
    }
  };

  return (
    <>
      <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md mx-auto bg-gray-800 rounded-2xl shadow-lg p-8 space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-cyan-400">
              Device Registration
            </h1>
            <p className="text-gray-400 mt-2">
              Enter your details to register this browser for attendance.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
                <input
                  type="text" id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                  placeholder="e.g., John Doe" required
                />
            </div>
            <div>
              <label htmlFor="stateCode" className="block text-sm font-medium text-gray-300 mb-1">State Code</label>
              <input
                type="text" id="stateCode" value={stateCode} onChange={handleStateCodeChange}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                placeholder="e.g., AB/23A/1234" maxLength={15} required
              />
            </div>

            {error && <p className="text-sm text-red-400 text-center">{error}</p>}

            <button
              type="submit" disabled={isLoading}
              className="w-full flex items-center justify-center bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-200">
              {isLoading ? <Spinner /> : <span>Register Device</span>}
            </button>
          </form>
          <div className="text-center text-xs text-gray-500 pt-4 border-t border-gray-700">
              <p>This will permanently lock your profile to this specific web browser.</p>
          </div>
        </div>
      </div>
      <Modal
        isOpen={!!modalMessage}
        onClose={() => setModalMessage(null)}
        title="Registration Blocked"
      >
        <p>{modalMessage}</p>
      </Modal>
    </>
  );
};


export default function App() {
  const {
    records,
    isLoading,
    error,
    hasClockedInToday,
    lastRecord,
    currentUser,
    registerProfile,
    clockIn,
  } = useAttendance();
  
  const [isAdmin, setIsAdmin] = useState(false);

  if (isAdmin) {
    return <AdminPage />;
  }

  if (isLoading && !currentUser) { // Show spinner only on initial load
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <Spinner />
      </div>
    );
  }
  
  if (!currentUser) {
    return <ProfileSetup onRegister={registerProfile} onAdminLogin={() => setIsAdmin(true)} isLoading={isLoading} />;
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans flex flex-col items-center p-4">
      <header className="w-full max-w-md flex justify-between items-center py-6 text-center">
        <div>
           <h1 className="text-3xl font-bold tracking-tight text-cyan-400">Geo-Attendance</h1>
           <p className="text-gray-400 mt-1 text-left">Welcome, {currentUser.fullName}.</p>
        </div>
      </header>
      
      <main className="w-full flex-grow flex flex-col items-center justify-center space-y-6">
        <AttendanceCard lastRecord={lastRecord} userProfile={currentUser} />

        {error && (
            <div className="w-full max-w-md mx-auto bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg" role="alert">
              <strong className="font-bold">Error: </strong>
              <span className="block sm:inline">{error}</span>
            </div>
        )}
        
        <div className="w-full max-w-md mx-auto">
            <button
              onClick={clockIn}
              disabled={hasClockedInToday || isLoading}
              className="w-full flex items-center justify-center bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-200 disabled:cursor-not-allowed"
            >
              {isLoading && !hasClockedInToday ? <Spinner /> : <Icon name="check" className="w-5 h-5 mr-2" />}
              <span>{hasClockedInToday ? 'Clocked In For Today' : 'Clock In'}</span>
            </button>
        </div>

        <DeviceDataReview />

        <HistoryList records={records} />

      </main>
      <footer className="py-4 text-center text-gray-600 text-xs">
          <p>&copy; {new Date().getFullYear()} Geo-Attendance Inc. All rights reserved.</p>
      </footer>
    </div>
  );
}
