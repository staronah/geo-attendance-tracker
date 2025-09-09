
export const ipService = {
  getIpAddress: async (): Promise<string> => {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      if (!response.ok) {
        throw new Error('Failed to fetch IP address');
      }
      const data = await response.json();
      return data.ip;
    } catch (error) {
      console.error('IP Service Error:', error);
      throw new Error('Could not retrieve IP address.');
    }
  },
};
