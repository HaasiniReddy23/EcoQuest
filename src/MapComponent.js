import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { X } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const MapComponent = ({ onClose, reports = [] }) => {
  const [userLocation, setUserLocation] = useState([17.385, 78.4867]); // Default: Hyderabad

  // Get user's real location
  React.useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => console.log('Location error:', error)
      );
    }
  }, []);

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md animate-fade-in flex items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] w-full max-w-4xl h-[600px] relative shadow-2xl">
        
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-green-500 to-emerald-500 p-6 rounded-t-[2.5rem] z-10 flex items-center justify-between">
          <h2 className="text-2xl font-black text-white">EcoQuest Map 🗺️</h2>
          <button 
            onClick={onClose}
            className="w-12 h-12 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors"
          >
            <X className="text-white" size={24} strokeWidth={3} />
          </button>
        </div>

        {/* Map */}
        <MapContainer 
          center={userLocation} 
          zoom={13} 
          style={{ height: '100%', width: '100%', borderRadius: '2.5rem' }}
          className="z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {/* User Location Marker */}
          <Marker position={userLocation}>
            <Popup>
              <div className="text-center font-bold">
                📍 You are here!
              </div>
            </Popup>
          </Marker>

          {/* Sample Report Markers (you can add real data later) */}
          {reports.map((report, idx) => (
            <Marker key={idx} position={report.location}>
              <Popup>
                <div className="font-bold text-sm">
                  🗑️ {report.description}<br/>
                  <span className="text-xs text-gray-500">{report.date}</span>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapComponent;
