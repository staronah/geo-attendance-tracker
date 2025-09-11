import { useState, useEffect, useCallback } from 'react';
import { deviceService } from '../services/deviceService';
import { ipService } from '../services/ipService';
import { locationService } from '../services/locationService';
import { GeolocationData } from '../types';

interface DeviceData {
  deviceId: string | null;
  ipAddress: string;
  location: GeolocationData;
}

export const useDeviceData = () => {
  const [deviceData, setDeviceData] = useState<DeviceData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const deviceId = deviceService.getDeviceId(); // Now a sync call
      const [ipAddress, location] = await Promise.all([
        ipService.getIpAddress(),
        locationService.getCurrentPosition(),
      ]);
      setDeviceData({ deviceId, ipAddress, location });
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred while fetching device data.');
      }
      setDeviceData(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { deviceData, isLoading, error, refresh: fetchData };
};