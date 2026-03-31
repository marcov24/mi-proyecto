import React, { useState, useRef } from 'react';
import { Play, Pause, Square } from 'lucide-react';
import { format } from 'date-fns';


interface PlaybackControlsProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  onStop: () => void;
  currentTime: number;
  startTime: number;
  endTime: number;
  onSeek: (time: number) => void;
  playbackSpeed: number;
  setPlaybackSpeed: (speed: number) => void;
  totalPoints: number;
  currentPointIndex: number;
}

const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  isPlaying,
  onPlayPause,
  onStop,
  currentTime,
  startTime,
  endTime,
  onSeek,
  playbackSpeed,
  setPlaybackSpeed,
}) => {
  const [isHoveringSlider, setIsHoveringSlider] = useState(false);
  const sliderRef = useRef<HTMLInputElement>(null);

  const formattedTime = (time: number) => {
    if (!time) return "--:--";
    return format(new Date(time), "dd/MM HH:mm:ss");
  };

  // Calculate percentage for tooltip position
  const getPercentage = () => {
    if (endTime === startTime) return 0;
    const pct = ((currentTime - startTime) / (endTime - startTime)) * 100;
    return Math.min(Math.max(pct, 0), 100);
  };

  return (
    <div className="bg-zinc-900 border-t border-zinc-800 p-2 flex flex-col gap-2">
      {/* Time Slider */}
      <div className="w-full flex items-center gap-2 relative">
        <span className="text-zinc-400 text-[10px] font-mono min-w-[80px] text-right">
          {formattedTime(currentTime)}
        </span>

        <div className="relative w-full flex items-center group">
          {/* Slider Tooltip */}
          {isHoveringSlider && (
            <div
              className="absolute -top-8 bg-white text-black text-[10px] font-bold py-0.5 px-2 rounded transform -translate-x-1/2 pointer-events-none z-50 shadow-lg"
              style={{ left: `${getPercentage()}%` }}
            >
              {formattedTime(currentTime)}
              <div className="absolute bottom-[-4px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4px] border-t-white"></div>
            </div>
          )}

          <input
            ref={sliderRef}
            type="range"
            min={startTime}
            max={endTime}
            value={currentTime}
            onChange={(e) => onSeek(Number(e.target.value))}
            onMouseEnter={() => setIsHoveringSlider(true)}
            onMouseLeave={() => setIsHoveringSlider(false)}
            className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400"
          />
        </div>

        <span className="text-zinc-400 text-[10px] font-mono min-w-[80px]">
          {formattedTime(endTime)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-4 px-4">

        {/* Left: Speed */}
        <div className="flex items-center gap-4">
          {/* Speed Control */}
          <div className="flex items-center border border-zinc-700 rounded overflow-hidden">
            <select
              value={playbackSpeed}
              onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
              className="bg-black/50 text-white text-[10px] p-0.5 rounded border border-zinc-700 outline-none"
            >
              <option value={0.1}>0.1x</option>
              <option value={0.25}>0.25x</option>
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={5}>5x</option>
              <option value={10}>10x</option>
            </select>
          </div>
        </div>

        {/* Center: Play Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={onStop}
            className="p-1.5 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-red-500 transition-colors"
            title="Detener"
          >
            <Square className="w-4 h-4 fill-current" />
          </button>

          <button
            onClick={onPlayPause}
            className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-full shadow-lg shadow-blue-500/20 transition-all hover:scale-110 active:scale-95"
            title={isPlaying ? "Pausar" : "Reproducir"}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>
        </div>

        {/* Right: Spacer for balance or extra stats */}
        <div className="w-[120px]"></div>
      </div>
    </div>
  );
};

export default PlaybackControls;
