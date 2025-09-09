
import React from 'react';
import { Icon } from './Icon';

export const DeviceDataReview: React.FC = () => {
  // Nigeria's country code is +234. The number is 08166068997.
  // For wa.me links, use the number in international format without the '+'.
  const whatsappNumber = "2348166068997";
  const whatsappLink = `https://wa.me/${whatsappNumber}`;

  return (
    <div className="w-full max-w-md mx-auto bg-gray-800 rounded-2xl shadow-lg p-6 mt-6 border-2 border-dashed border-cyan-700">
       <div className="flex flex-col items-center text-center">
          <h3 className="text-xl font-bold text-cyan-400 tracking-wide">Advertise With Us</h3>
          <p className="text-gray-400 mt-2 mb-4">
            Connect with us on WhatsApp to get started.
          </p>
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center space-x-3 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg transition-transform transform hover:scale-105"
            aria-label="Connect with us on WhatsApp"
          >
            <Icon name="whatsapp" className="w-6 h-6" />
            <span>Chat on WhatsApp</span>
          </a>
           <p className="text-gray-500 text-sm mt-4 font-mono tracking-wider">
            08166068997
          </p>
       </div>
    </div>
  );
};
