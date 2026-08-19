import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';

interface RomMetadata {
  boxArtUrl?: string;
  developer?: string;
  genre?: string;
  description?: string;
}

interface RomMetadataDisplayProps {
  title: string;
}

export const RomMetadataDisplay: React.FC<RomMetadataDisplayProps> = ({ title }) => {
  const [metadata, setMetadata] = useState<RomMetadata | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setLoading(true);
    fetch('/api/rom-metadata', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    })
      .then(res => res.json())
      .then(data => {
        setMetadata(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [title]);

  if (loading) return <div className="text-[9px] text-zinc-500 font-mono">FETCHING METADATA...</div>;
  if (!metadata) return null;

  return (
    <div className="bg-black border border-amber-500/20 rounded-xl p-3 space-y-2">
      {metadata.boxArtUrl && (
        <img src={metadata.boxArtUrl} alt="Box Art" className="w-16 h-16 rounded object-cover border border-amber-500/30" referrerPolicy="no-referrer" />
      )}
      <div className="space-y-0.5 font-mono text-[9px] uppercase tracking-wider">
        {metadata.developer && <p className="text-amber-500 font-black">DEV: <span className="text-zinc-300">{metadata.developer}</span></p>}
        {metadata.genre && <p className="text-amber-500 font-black">GENRE: <span className="text-zinc-300">{metadata.genre}</span></p>}
        {metadata.description && <p className="text-zinc-500 normal-case leading-relaxed">{metadata.description}</p>}
      </div>
    </div>
  );
};
