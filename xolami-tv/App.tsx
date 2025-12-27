
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Channel } from './types';
import { fetchAndParseM3U } from './services/m3uParser';
import { getSmartRecommendations, getAIGreeting } from './services/geminiService';
import VideoPlayer from './components/VideoPlayer';
import ChannelCard from './components/ChannelCard';

const PLAYLIST_URL = 'https://iptv-org.github.io/iptv/index.m3u';

const App: React.FC = () => {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [filteredChannels, setFilteredChannels] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [aiGreeting, setAiGreeting] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState<{channelId: string, reason: string}[]>([]);

  // Fetch playlist on mount
  useEffect(() => {
    const initApp = async () => {
      try {
        setLoading(true);
        const data = await fetchAndParseM3U(PLAYLIST_URL);
        setChannels(data);
        setFilteredChannels(data);
        
        // Pick initial channel
        if (data.length > 0) setSelectedChannel(data[0]);

        // Get AI greeting
        const greeting = await getAIGreeting();
        setAiGreeting(greeting);
      } catch (err) {
        setError('Failed to load playlist. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    initApp();
  }, []);

  // Filter logic
  useEffect(() => {
    let result = channels;
    if (activeCategory !== 'All') {
      result = result.filter(c => c.group === activeCategory);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c => 
        c.name.toLowerCase().includes(q) || 
        c.group.toLowerCase().includes(q)
      );
    }
    setFilteredChannels(result);
  }, [channels, searchQuery, activeCategory]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(channels.map(c => c.group)));
    return ['All', ...cats.sort()].slice(0, 15); // limit categories for UI space
  }, [channels]);

  const handleAiSearch = async () => {
    if (!searchQuery) return;
    setIsAiLoading(true);
    try {
      const recs = await getSmartRecommendations(searchQuery, channels);
      setAiRecommendations(recs);
      
      // Auto-select the first recommendation if found
      if (recs.length > 0) {
        const found = channels.find(c => c.id === recs[0].channelId);
        if (found) setSelectedChannel(found);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white space-y-6">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Xolami TV Experience</h1>
          <p className="text-slate-400 animate-pulse">Summoning premium streams with Hani's power...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className="w-64 border-r border-slate-800 flex-shrink-0 flex flex-col hidden md:flex">
        <div className="p-6 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center space-x-2 text-indigo-400">
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
              <path d="M21 16.5c0 .38-.21.71-.53.88l-7.9 4.44c-.16.09-.36.14-.57.14s-.41-.05-.57-.14l-7.9-4.44c-.31-.17-.53-.51-.53-.88V7.5c0-.38.21-.71.53-.88l7.9-4.44c.16-.09.36-.14.57-.14s.41.05.57.14l7.9 4.44c.31.17.53.51.53.88v9z"/>
            </svg>
            <span className="font-bold text-xl tracking-tighter text-white uppercase">Xolami TV</span>
          </div>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          <h2 className="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-widest">Categories</h2>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                activeCategory === cat 
                ? 'bg-indigo-600/10 text-indigo-400 border-l-2 border-indigo-500' 
                : 'text-slate-400 hover:bg-slate-900 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </nav>

        <div className="p-4 bg-slate-900/30 text-xs text-slate-500 border-t border-slate-800">
          <p className="font-medium text-slate-400">Powered by Hani</p>
          <p className="mt-1 opacity-50">Xolami TV Client v1.0</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 border-b border-slate-800 flex items-center justify-between px-8 bg-slate-950/80 backdrop-blur-md sticky top-0 z-20">
          <div className="flex-1 max-w-2xl relative group">
            <input
              type="text"
              placeholder="Search or ask Gemini (e.g. 'Show me French news')..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAiSearch()}
              className="w-full bg-slate-900 border border-slate-800 rounded-full py-2.5 px-6 pl-12 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-sm placeholder-slate-500"
            />
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <button 
                onClick={handleAiSearch}
                disabled={isAiLoading || !searchQuery}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 hover:bg-indigo-500 rounded-full transition-colors disabled:opacity-50 disabled:hover:bg-transparent"
                title="AI Smart Search"
            >
                {isAiLoading ? (
                    <div className="w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                    <svg className="w-5 h-5 text-indigo-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
                    </svg>
                )}
            </button>
          </div>
          
          <div className="ml-6 flex items-center space-x-4">
            <div className="hidden lg:block text-right">
                <p className="text-xs text-slate-500 uppercase font-bold tracking-tighter">Xolami AI</p>
                <p className="text-sm text-indigo-400 truncate max-w-[200px]">{aiGreeting || 'Ready to stream'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/></svg>
            </div>
          </div>
        </header>

        {/* Dynamic Viewport */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {/* Main Player Section */}
          <section className="mb-10">
            {selectedChannel ? (
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    <div className="lg:col-span-3">
                        <VideoPlayer channel={selectedChannel} />
                    </div>
                    <div className="flex flex-col space-y-4">
                        <div className="p-6 bg-slate-900 rounded-xl border border-slate-800">
                            <h3 className="text-lg font-bold mb-2">Live Information</h3>
                            <div className="flex items-center space-x-2 text-red-500 mb-4">
                                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                                <span className="text-xs font-bold uppercase tracking-wider">On Air</span>
                            </div>
                            <p className="text-slate-400 text-sm leading-relaxed">
                                You are currently watching <span className="text-indigo-400 font-semibold">{selectedChannel.name}</span>. 
                                This stream is part of the <span className="italic">{selectedChannel.group}</span> collection on Xolami TV.
                            </p>
                            <div className="mt-6 pt-6 border-t border-slate-800 flex justify-between items-center">
                                <button className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                                </button>
                                <button className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                                </button>
                                <button className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
                                    Maximize
                                </button>
                            </div>
                        </div>

                        {aiRecommendations.length > 0 && (
                            <div className="p-6 bg-indigo-900/20 border border-indigo-500/30 rounded-xl">
                                <div className="flex items-center space-x-2 mb-3">
                                    <svg className="w-5 h-5 text-indigo-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>
                                    <h3 className="text-sm font-bold text-indigo-300">Xolami Suggests</h3>
                                </div>
                                <p className="text-xs text-indigo-200/70 italic mb-3">
                                    "{aiRecommendations[0].reason}"
                                </p>
                                <button 
                                    onClick={() => {
                                        const found = channels.find(c => c.id === aiRecommendations[0].channelId);
                                        if (found) setSelectedChannel(found);
                                    }}
                                    className="w-full py-2 bg-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-500 transition-colors"
                                >
                                    Switch now
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="h-[50vh] flex flex-col items-center justify-center bg-slate-900 rounded-2xl border border-slate-800 p-12 text-center">
                    <svg className="w-20 h-20 text-slate-700 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <h2 className="text-2xl font-bold mb-2">Welcome to Xolami TV</h2>
                    <p className="text-slate-500 max-w-md">Experience cinematic streaming powered by Hani. Select a channel to begin (Ad-supported experience).</p>
                </div>
            )}
          </section>

          {/* Grid Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold border-l-4 border-indigo-500 pl-4">
                    {activeCategory} Channels 
                    <span className="ml-2 text-slate-500 font-normal text-sm">({filteredChannels.length})</span>
                </h2>
                <div className="flex space-x-2">
                    <button className="p-2 bg-slate-900 rounded-lg text-slate-400 hover:text-white border border-slate-800 transition-all">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" /></svg>
                    </button>
                    <button className="p-2 bg-indigo-600 rounded-lg text-white transition-all">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                    </button>
                </div>
            </div>

            {filteredChannels.length === 0 ? (
                <div className="py-20 text-center">
                    <p className="text-slate-500 italic">No channels found matching your criteria.</p>
                    <button 
                        onClick={() => { setSearchQuery(''); setActiveCategory('All'); }}
                        className="mt-4 text-indigo-400 hover:underline"
                    >
                        Clear all filters
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
                    {filteredChannels.slice(0, 48).map(channel => (
                        <ChannelCard
                            key={`${channel.id}-${channel.name}`}
                            channel={channel}
                            isSelected={selectedChannel?.id === channel.id}
                            onClick={() => setSelectedChannel(channel)}
                        />
                    ))}
                </div>
            )}
            
            {filteredChannels.length > 48 && (
                <div className="mt-12 text-center pb-12">
                    <button 
                        className="px-8 py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-full text-sm font-semibold transition-all hover:border-slate-700"
                        onClick={() => {/* Implement pagination or infinite scroll */}}
                    >
                        Explore More
                    </button>
                </div>
            )}
          </section>
        </div>
      </main>

      {/* Global Error Toast */}
      {error && (
        <div className="fixed bottom-8 right-8 bg-red-600 text-white px-6 py-4 rounded-xl shadow-2xl z-50 flex items-center space-x-4 animate-bounce">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            <span className="font-semibold">{error}</span>
            <button onClick={() => setError(null)} className="opacity-70 hover:opacity-100">&times;</button>
        </div>
      )}
    </div>
  );
};

export default App;
