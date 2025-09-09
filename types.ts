export enum AttendanceType {
  IN = 'IN',
}

export interface GeolocationData {
  lat: number;
  lon: number;
}

export interface UserProfile {
  fullName: string;
  stateCode: string;
  firebaseKey?: string;
}

export interface AttendanceRecord {
  id: string;
  type: AttendanceType;
  timestamp: number;
  deviceId: string;
  ipAddress: string;
  location: GeolocationData;
  fullName: string;
  stateCode: string;
  isValid: boolean;
}

export interface AdminStatus {
    isOpen: boolean;
    hostLocation: GeolocationData;
    date: string; // YYYY-MM-DD
}
