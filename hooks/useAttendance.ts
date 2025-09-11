import { useState, useEffect, useCallback } from 'react';
import { AttendanceRecord, AttendanceType, UserProfile } from '../types';
import { deviceService } from '../services/deviceService';
import { ipService } from '../services/ipService';
import { locationService } from '../services/locationService';
import { firebaseService } from '../services/firebaseService';
import { calculateDistance } from '../utils/geolocation';

const getTodayDateString = () => new Date().toISOString().split('T')[0];

export const useAttendance = () => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [userFirebaseKey, setUserFirebaseKey] = useState<string | null>(null);

  // Auto-login and data fetch effect
  useEffect(() => {
    const initialize = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const deviceId = deviceService.getDeviceId(); // Reads from cookie

            if (deviceId) {
                const userData = await firebaseService.getUserProfileAndKeyByDeviceId(deviceId);

                if (userData) {
                    const fullProfile = { ...userData.profile, firebaseKey: userData.key };
                    deviceService.saveCurrentUser(fullProfile);
                    setCurrentUser(userData.profile);
                    setUserFirebaseKey(userData.key);
                    
                    const history = await firebaseService.getAttendanceHistory(userData.key);
                    setRecords(history);
                } else {
                    // Stale cookie without a matching DB user, clear local session
                    deviceService.clearCurrentUser();
                }
            }
        } catch (e) {
            console.error("Failed during initialization", e);
            const errorMessage = e instanceof Error ? e.message : "An unexpected error occurred.";
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };
    initialize();
  }, []);


  const registerProfile = useCallback(async (profile: UserProfile) => {
    setIsLoading(true);
    setError(null);
    try {
        // Generate a new UID, save it to a cookie, and use it for registration
        const deviceId = deviceService.generateAndSaveDeviceId();
        const newKey = await firebaseService.registerDevice(profile, deviceId);
        
        const fullProfile = { ...profile, firebaseKey: newKey };
        deviceService.saveCurrentUser(fullProfile);
        
        setCurrentUser(profile);
        setUserFirebaseKey(newKey);
        setRecords([]); // Start with empty history for new user
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred during registration.';
      setError(errorMessage);
      throw new Error(errorMessage); // Re-throw to be caught in component
    } finally {
        setIsLoading(false);
    }
  }, []);


  const lastRecord = records.length > 0 ? records[records.length - 1] : null;
  const hasClockedInToday = !!lastRecord && (new Date(lastRecord.timestamp).toDateString() === new Date().toDateString());

  const recordAttendance = useCallback(async () => {
    if (!currentUser || !userFirebaseKey) {
      setError("User session is invalid. Please restart the application.");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    try {
      // 1. Check admin status first
      const adminStatus = await firebaseService.getAdminStatus();
      const today = getTodayDateString();

      if (!adminStatus || !adminStatus.isOpen || adminStatus.date !== today) {
        throw new Error("Check-in is currently closed by the administrator.");
      }
      
      const { hostLocation } = adminStatus;

      // 2. Get user's device data
      const deviceId = deviceService.getDeviceId();
      if (!deviceId) {
          throw new Error("Device ID not found. Please register this device first.");
      }

      const [ipAddress, location] = await Promise.all([
        ipService.getIpAddress(),
        locationService.getCurrentPosition(),
      ]);

      // 3. Validate distance
      const distance = calculateDistance(location, hostLocation);
      const isValid = distance <= 0.2; // 0.2 km = 200 meters

      const newRecord: AttendanceRecord = {
        id: crypto.randomUUID(),
        type: AttendanceType.IN,
        timestamp: Date.now(),
        deviceId,
        ipAddress,
        location,
        fullName: currentUser.fullName,
        stateCode: currentUser.stateCode,
        isValid,
      };
      
      await firebaseService.saveAttendanceLog(userFirebaseKey, newRecord);

      // Optimistically update UI
      setRecords(prevRecords => [...prevRecords, newRecord]);

    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, userFirebaseKey]);

  const clockIn = useCallback(() => {
    recordAttendance();
  }, [recordAttendance]);

  return {
    records,
    isLoading,
    error,
    hasClockedInToday,
    lastRecord,
    currentUser,
    registerProfile,
    clockIn,
  };
};