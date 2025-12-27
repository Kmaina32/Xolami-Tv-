
import React, { useEffect, useRef, useState } from 'react';
import { Channel } from '../types';

interface VideoPlayerProps {
  channel: Channel;
}

declare global {
  interface Window {
    Hls: any;
  }
}

// Cinematic placeholder ads
const AD_SAMPLES = [
  "https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
];

const VideoPlayer: React.FC<VideoPlayerProps> = ({ channel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdPlaying, setIsAdPlaying] = useState(true);
  const [adCountdown, setAdCountdown] = useState(5);
  const [canSkip, setCanSkip] = useState(false);
  const [currentAdUrl, setCurrentAdUrl] = useState('');

  // Reset ad state when channel changes
  useEffect(() => {
    setIsAdPlaying(true);
    setAdCountdown(5);
    setCanSkip(false);
    // Pick a random ad
    setCurrentAdUrl(AD_SAMPLES[Math.floor(Math.random() * AD_SAMPLES.length)]);
  }, [channel.id]);

  // Ad Timer Logic
  useEffect(() => {
    let timer: number;
    if (isAdPlaying && adCountdown > 0) {
      timer = window.setInterval(() => {
        setAdCountdown((prev) => prev - 1);
      }, 1000);
    } else if (adCountdown === 0) {
      setCanSkip(true);
    }
    return () => clearInterval(timer);
  }, [isAdPlaying, adCountdown]);

  // Main Stream HLS Logic
  useEffect(() => {
    if (isAdPlaying) return; // Wait for ad to finish

    const video = videoRef.current;
    if (!video) return;

    setError(null);

    if (window.Hls.isSupported()) {
      const hls = new window.Hls();
      hls.loadSource(channel.url);
      hls.attachMedia(video);
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(e => console.error("Auto-play failed", e));
      });
      hls.on(window.Hls.Events.ERROR, (event: any, data: any) => {
        if (data.fatal) {
          setError(`Stream Unavailable: ${data.type}`);
        }
      });

      return () => {
        hls.destroy();
      };
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = channel.url;
      video.addEventListener('loadedmetadata', () => {
        video.play().catch(e => console.error("Auto-play failed", e));
      });
    } else {
      setError("HLS is not supported in this browser.");
    }
  }, [channel, isAdPlaying]);

  const handleSkipAd = () => {
    setIsAdPlaying(false);
  };

  const handleAdEnded = () => {
    setIsAdPlaying(false);
  };

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-slate-800 group">
      {/* Error State */}
      {error && !isAdPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/90 text-red-400 z-30 p-4 text-center">
          <div className="space-y-2">
            <svg className="w-12 h-12 mx-auto opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="font-semibold">{error}</p>
            <p className="text-sm opacity-70">The broadcast might be temporarily offline.</p>
          </div>
        </div>
      )}

      {/* Video Element */}
      {isAdPlaying ? (
        <video
          key={currentAdUrl}
          src={currentAdUrl}
          className="w-full h-full object-cover"
          autoPlay
          muted={false}
          onEnded={handleAdEnded}
        />
      ) : (
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          controls
          playsInline
        />
      )}

      {/* Ad Overlays */}
      {isAdPlaying && (
        <>
          <div className="absolute top-6 left-6 flex items-center space-x-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-md border border-white/10 z-40">
            <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-white">Xolami Sponsored</span>
          </div>

          <div className="absolute bottom-10 right-0 z-40">
            {canSkip ? (
              <button
                onClick={handleSkipAd}
                className="flex items-center space-x-2 bg-black/80 hover:bg-black border-l border-y border-white/20 px-6 py-3 text-white transition-all transform hover:translate-x-[-4px]"
              >
                <span className="text-sm font-bold uppercase tracking-wider">Skip Ad</span>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                </svg>
              </button>
            ) : (
              <div className="bg-black/60 backdrop-blur-md px-6 py-3 border-l border-y border-white/10 text-white/90">
                <span className="text-xs font-medium">Skip Ad in {adCountdown}s</span>
              </div>
            )}
          </div>
          
          {/* Ad Progress Bar */}
          <div className="absolute bottom-0 left-0 w-full h-1 bg-white/10 overflow-hidden z-40">
            <div 
              className="h-full bg-indigo-500 transition-all duration-1000 ease-linear"
              style={{ width: `${((5 - adCountdown) / 5) * 100}%` }}
            />
          </div>
        </>
      )}

      {/* Channel Info Overlay (Hidden during ad) */}
      {!isAdPlaying && (
        <div className="absolute bottom-16 left-6 p-4 bg-gradient-to-t from-black/80 to-transparent w-full pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
          <h2 className="text-2xl font-bold text-white drop-shadow-md">{channel.name}</h2>
          <p className="text-slate-300 text-sm">{channel.group}</p>
        </div>
      )}
    </div>
  );
};

export default VideoPlayer;
