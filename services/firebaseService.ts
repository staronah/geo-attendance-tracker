import { UserProfile, AttendanceRecord, AdminStatus } from '../types';

const FIREBASE_DB_URL = 'https://vendor-73ec1-default-rtdb.firebaseio.com';

// The structure of a user record in Firebase, including the deviceId
interface DeviceRecord extends UserProfile {
    deviceId: string;
    records?: { [recordKey: string]: AttendanceRecord };
}

// The structure of the entire /devices path in Firebase
type FirebaseDeviceRecords = { [firebaseKey: string]: DeviceRecord };


// Private helper to find a user and their key.
const _findUserInRecords = (
    records: FirebaseDeviceRecords, 
    predicate: (user: DeviceRecord) => boolean
): { key: string; profile: DeviceRecord } | null => {
    for (const key in records) {
        if (Object.prototype.hasOwnProperty.call(records, key)) {
            const user = records[key];
            if (predicate(user)) {
                return { key, profile: user };
            }
        }
    }
    return null;
};


export const firebaseService = {
    // Returns the user's firebase key and their profile
    getUserProfileAndKeyByDeviceId: async (deviceId: string): Promise<{ key: string; profile: UserProfile } | null> => {
        try {
            const response = await fetch(`${FIREBASE_DB_URL}/devices.json`);
            if (!response.ok) {
                if (response.status === 404) return null;
                throw new Error('Failed to connect to the database.');
            }
            const data: FirebaseDeviceRecords | null = await response.json();
            if (!data) return null;

            const foundUser = _findUserInRecords(data, (user) => user.deviceId === deviceId);
            
            if (foundUser) {
                 const { deviceId: _, records, ...userProfile } = foundUser.profile;
                 return { key: foundUser.key, profile: userProfile };
            }
            return null;
        } catch (error) {
            console.error('Firebase GetProfile Error:', error);
            return null; 
        }
    },
    
    // Registers a device and returns the new user's Firebase key
    registerDevice: async (profile: UserProfile, deviceId: string): Promise<string> => {
        try {
            const response = await fetch(`${FIREBASE_DB_URL}/devices.json`);
            if (!response.ok && response.status !== 404) {
                 throw new Error('Failed to connect to the database.');
            }
            const data: FirebaseDeviceRecords | null = await response.json();

            if (data) {
                const existingUser = _findUserInRecords(data, (user) => user.stateCode === profile.stateCode);
                if (existingUser) {
                    if (existingUser.profile.deviceId !== deviceId) {
                         throw new Error('The device and the web browser for first login must be used and if cant be access contact your CDS Officer');
                    }
                     throw new Error('This user is already registered on this device.');
                }

                const deviceExists = _findUserInRecords(data, (user) => user.deviceId === deviceId);
                if (deviceExists) {
                    throw new Error('This web browser is already registered to another user.');
                }
            }

            const newDeviceRecord: DeviceRecord = {
                ...profile,
                deviceId,
            };

            const postResponse = await fetch(`${FIREBASE_DB_URL}/devices.json`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newDeviceRecord),
            });

            if (!postResponse.ok) {
                throw new Error('Failed to save profile to the database.');
            }
            
            const postResult = await postResponse.json();
            if (!postResult || !postResult.name) {
                throw new Error('Database did not return a key for the new user.');
            }
            
            return postResult.name; // This is the new Firebase key

        } catch (error) {
            console.error('Firebase Register Error:', error);
            if (error instanceof Error) throw error;
            throw new Error('An unexpected registration error occurred.');
        }
    },

    saveAttendanceLog: async (userFirebaseKey: string, record: AttendanceRecord): Promise<void> => {
        try {
            const date = new Date(record.timestamp).toISOString().split('T')[0]; // YYYY-MM-DD
            
            // Use PUT with a predictable ID to write to multiple locations
            const recordPath = `/devices/${userFirebaseKey}/records/${record.id}.json`;
            const logPath = `/logs/${date}/${record.id}.json`;

            const recordPayload = {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(record),
            };

            const [recordResponse, logResponse] = await Promise.all([
                fetch(`${FIREBASE_DB_URL}${recordPath}`, recordPayload),
// FIX: Corrected typo in FIREBASE_DB_URL from FIREBAE_DB_URL.
                fetch(`${FIREBASE_DB_URL}${logPath}`, recordPayload)
            ]);
            
            if (!recordResponse.ok || !logResponse.ok) {
                throw new Error('Failed to save attendance log to one or more database paths.');
            }
        } catch (error) {
            console.error('Firebase SaveLog Error:', error);
            if (error instanceof Error) throw error;
            throw new Error('An unexpected error occurred while saving the log.');
        }
    },
    
    getAttendanceHistory: async (userFirebaseKey: string): Promise<AttendanceRecord[]> => {
        try {
            const response = await fetch(`${FIREBASE_DB_URL}/devices/${userFirebaseKey}/records.json`);
             if (!response.ok) {
                if (response.status === 404) return [];
                throw new Error('Failed to fetch attendance history.');
            }
            const data: { [recordKey: string]: AttendanceRecord } | null = await response.json();
            if (!data) return [];

            return Object.values(data).sort((a, b) => a.timestamp - b.timestamp);
            
        } catch (error) {
             console.error('Firebase GetHistory Error:', error);
             throw new Error('Could not retrieve attendance history from the server.');
        }
    },

    // --- Admin Functions ---
    getAdminStatus: async (): Promise<AdminStatus | null> => {
        try {
            const response = await fetch(`${FIREBASE_DB_URL}/admin/status.json`);
            if (!response.ok) {
                if (response.status === 404) return null;
                throw new Error('Could not fetch admin status.');
            }
            return await response.json();
        } catch (error) {
            console.error('Firebase getAdminStatus Error:', error);
            throw new Error('Failed to retrieve admin status.');
        }
    },

    setAdminStatus: async (status: AdminStatus): Promise<void> => {
        try {
            const response = await fetch(`${FIREBASE_DB_URL}/admin/status.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(status),
            });
            if (!response.ok) {
                throw new Error('Failed to update admin status.');
            }
        } catch (error) {
            console.error('Firebase setAdminStatus Error:', error);
            throw new Error('Could not update admin status in the database.');
        }
    },

    getLogsForDate: async (date: string): Promise<AttendanceRecord[]> => { // date in YYYY-MM-DD
        try {
            const response = await fetch(`${FIREBASE_DB_URL}/logs/${date}.json`);
            if (!response.ok) {
                if (response.status === 404) return [];
                throw new Error('Failed to fetch logs for the selected date.');
            }
            const data: { [recordKey: string]: AttendanceRecord } | null = await response.json();
            if (!data) return [];
            return Object.values(data).sort((a, b) => a.timestamp - b.timestamp);
        } catch (error) {
            console.error('Firebase getLogsForDate Error:', error);
            throw new Error('Could not retrieve daily logs.');
        }
    },
};