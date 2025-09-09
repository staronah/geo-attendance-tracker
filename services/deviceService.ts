import { UserProfile } from '../types';

const DEVICE_ID_KEY = 'geo-attendance-device-id';
const CURRENT_USER_KEY = 'geo-attendance-current-user';

// Helper function to hash a string using SHA-256
export async function sha256(message: string): Promise<string> {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    // convert bytes to hex string
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
}

/**
 * Generates a fingerprint using the browser's Canvas API.
 * The rendered image is highly dependent on the OS, graphics hardware, and drivers,
 * making it a stable fingerprint across different browsers on the same device.
 */
function getCanvasFingerprint(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 50;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return 'no_canvas_support';
    }

    // A combination of text and graphics to generate a unique image
    const text = 'abcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=~`[]{}|;:",./<>?';
    ctx.textBaseline = 'top';
    ctx.font = "14px 'Arial'";
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f60';
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText(text, 2, 15);
    ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
    ctx.fillText(text, 4, 17);

    return canvas.toDataURL();
  } catch (e) {
    console.error('Canvas fingerprinting error:', e);
    return 'canvas_error';
  }
}


/**
 * Generates a device fingerprint based on stable, cross-browser properties.
 * This creates a more persistent ID that is consistent even if the browser is changed
 * or localStorage is cleared on the same machine.
 */
async function generateFingerprint(): Promise<string> {
    const components = [
        getCanvasFingerprint(),
        String(screen.colorDepth),
        navigator.platform,
        String(new Date().getTimezoneOffset()),
        navigator.language,
        String(navigator.hardwareConcurrency),
    ];

    const fingerprintString = components.join('---');
    return sha256(fingerprintString);
}


export const deviceService = {
  getDeviceId: async (): Promise<string> => {
    return generateFingerprint();
  },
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
