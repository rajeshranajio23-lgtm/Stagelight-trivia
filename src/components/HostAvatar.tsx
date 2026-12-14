import React from 'react';
import { HostPersona } from '../types/trivia';

interface HostAvatarProps {
  host: HostPersona;
  sizeClass?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AI';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const HostAvatar: React.FC<HostAvatarProps> = ({
  host,
  sizeClass = 'h-16 w-16',
}) => {
  return (
    <div
      className={`${sizeClass} shrink-0 overflow-hidden rounded-xl border border-white/15 bg-slate-800`}
    >
      {host.portraitUrl ? (
        <img
          src={host.portraitUrl}
          alt={host.name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1e293b] to-[#0f172a] font-display text-lg font-bold tracking-wider text-amber-400">
          {getInitials(host.name)}
        </div>
      )}
    </div>
  );
};
