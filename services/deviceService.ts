import { UserProfile } from '../types';

const UID_COOKIE_KEY = 'geo-attendance-uid';
const CURRENT_USER_KEY = 'geo-attendance-current-user';

// Helper to set a cookie
function setCookie(name: string, value: string, days: number): void {
    let expires = "";
    if (days) {
        const date = new Date();
        date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
        expires = "; expires=" + date.toUTCString();
    }
    // Add SameSite=Lax and Secure for better security practices
    document.cookie = name + "=" + (value || "")  + expires + "; path=/; SameSite=Lax; Secure";
}

// Helper to get a cookie
function getCookie(name: string): string | null {
    const nameEQ = name + "=";
    const ca = document.cookie.split(';');
    for(let i=0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) === ' ') c = c.substring(1, c.length);
        if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
    }
    return null;
}

export const deviceService = {
  /**
   * Gets the unique device ID from the browser cookie.
   * @returns The UID string, or null if not found.
   */
  getDeviceId: (): string | null => {
    return getCookie(UID_COOKIE_KEY);
  },

  /**
   * Generates a new unique ID, saves it in a cookie for 1 year, and returns it.
   * This should be called during new user registration.
   * @returns The newly generated UID string.
   */
  generateAndSaveDeviceId: (): string => {
    const newUid = crypto.randomUUID();
    setCookie(UID_COOKIE_KEY, newUid, 365);
    return newUid;
  },
  
  // The rest of the service remains for user profile management in localStorage.
  getCurrentUser: (): UserProfile | null => {
    const profileJson = localStorage.getItem(CURRENT_USER_KEY);
    if (!profileJson) {
      return null;
    }
    try {
      return JSON.parse(profileJson);
    } catch (e) {
      console.error("Failed to parse user profile", e);
      return null;
    }
  },

  saveCurrentUser: (profile: UserProfile): void => {
    try {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
    } catch (e) {
      console.error("Failed to save user profile", e);
      throw new Error("Could not save user session.");
    }
  },

  clearCurrentUser: (): void => {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
};