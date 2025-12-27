
import React from 'react';
import { Channel } from '../types';

interface ChannelCardProps {
  channel: Channel;
  isSelected: boolean;
  onClick: () => void;
}

const ChannelCard: React.FC<ChannelCardProps> = ({ channel, isSelected, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`group relative cursor-pointer rounded-lg overflow-hidden transition-all duration-300 transform hover:scale-105 active:scale-95 ${
        isSelected ? 'ring-2 ring-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.4)]' : 'ring-1 ring-slate-800'
      } bg-slate-900 hover:bg-slate-800`}
    >
      <div className="aspect-[4/3] relative overflow-hidden bg-slate-950">
        <img
          src={channel.logo}
          alt={channel.name}
          className="w-full h-full object-contain p-4 opacity-80 group-hover:opacity-100 transition-opacity"
          onError={(e) => {
            (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${channel.name}/200/200`;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-60" />
      </div>
      <div className="p-3">
        <h3 className="text-sm font-semibold truncate group-hover:text-indigo-400 transition-colors">
          {channel.name}
        </h3>
        <p className="text-[10px] text-slate-500 uppercase tracking-wider truncate">
          {channel.group}
        </p>
      </div>
      {isSelected && (
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
      )}
    </div>
  );
};

export default ChannelCard;
