// src/components/BlackBerryMapsStudio.tsx
import React, { useEffect, useState } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { Compass, MapPin, Search, Radio } from 'lucide-react';

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

function ArcadesSearch({ query }: { query: string }) {
  const placesLib = useMapsLibrary('places');
  const map = useMap();
  const [places, setPlaces] = useState<google.maps.places.Place[]>([]);

  useEffect(() => {
    if (!placesLib || !query) return;
    placesLib.Place.searchByText({
      textQuery: query,
      fields: ['displayName', 'location', 'formattedAddress'],
      locationBias: map?.getCenter(),
      maxResultCount: 8,
    }).then(({ places }) => setPlaces(places));
  }, [placesLib, query, map]);

  return (
    <>
      {places.map((p) => (
        <AdvancedMarker 
          key={p.id} 
          position={p.location} 
          title={p.displayName}
        >
          <Pin background="#005B94" glyphColor="#fff" borderColor="#002244" />
        </AdvancedMarker>
      ))}
    </>
  );
}

export const BlackBerryMapsStudio: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('retro arcade gaming');

  if (!hasValidKey) {
    return (
      <div className="flex items-center justify-center h-full bg-zinc-950 text-zinc-200 p-6 font-mono">
        <div className="max-w-md bg-zinc-900 border border-zinc-800 rounded-xl p-6 shadow-2xl">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-3 bg-blue-600/20 border border-blue-500/40 rounded-lg text-blue-400">
              <Compass className="w-6 h-6 animate-spin" style={{ animationDuration: '10s' }} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-wider">BLACKBERRY MAPS 7</h2>
              <p className="text-xs text-zinc-400">Google Maps Platform Integration Required</p>
            </div>
          </div>
          
          <div className="space-y-3 text-xs text-zinc-300 leading-relaxed mb-6">
            <p className="font-semibold text-blue-400">To enable BlackBerry Maps & Netplay Radar:</p>
            <ol className="list-decimal list-inside space-y-1.5 pl-1">
              <li>Get an API key: <a href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp-code-assist-ais" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline">Get an API Key</a></li>
              <li>When the <strong>"Enter your environment variable to continue"</strong> popup appears, paste your API key and press <strong>Enter</strong>.</li>
              <li>Or manually: Open <strong>Settings</strong> (⚙️ gear icon, top-right corner) → <strong>Secrets</strong> → type <code>GOOGLE_MAPS_PLATFORM_KEY</code> → <strong>Enter</strong> → paste key → <strong>Enter</strong>.</li>
            </ol>
            <p className="text-[11px] text-zinc-500 italic">The app rebuilds automatically after you add the secret.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-zinc-100 font-mono select-none">
      {/* BB Maps Header Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 bg-zinc-900 border-b border-zinc-800">
        <div className="flex items-center space-x-2">
          <MapPin className="w-4 h-4 text-blue-400" />
          <span className="text-xs font-black tracking-widest text-zinc-200 uppercase">BlackBerry® Maps 7.1 GPS</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search arcades, LAN spots..."
              className="pl-8 pr-3 py-1 bg-black/60 border border-zinc-700 rounded text-xs text-white focus:outline-none focus:border-blue-500 w-56"
            />
          </div>
          <button 
            onClick={() => setSearchQuery('retro arcade gaming')}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-bold transition-colors shadow"
          >
            Find
          </button>
        </div>
      </div>

      {/* Map Viewport */}
      <div className="flex-1 relative w-full h-full" style={{ minHeight: '400px' }}>
        <APIProvider apiKey={API_KEY} version="weekly">
          <Map
            defaultCenter={{ lat: 37.7749, lng: -122.4194 }}
            defaultZoom={13}
            mapId="BBOS7_MAPS_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <AdvancedMarker position={{ lat: 37.7749, lng: -122.4194 }} title="BlackBerry HQ / Emulator Hub">
              <Pin background="#005B94" glyphColor="#fff" borderColor="#002244" />
            </AdvancedMarker>
            <ArcadesSearch query={searchQuery} />
          </Map>
        </APIProvider>

        {/* HUD Overlay */}
        <div className="absolute bottom-4 left-4 z-20 pointer-events-none flex items-center space-x-2 px-3 py-1.5 bg-black/80 backdrop-blur-md rounded border border-white/15 text-[10px] text-zinc-300 shadow-xl">
          <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
          <span>GPS FIX: ACTIVE (LAT: 37.7749, LNG: -122.4194)</span>
        </div>
      </div>
    </div>
  );
};
