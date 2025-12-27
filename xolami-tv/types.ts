
export interface Channel {
  id: string;
  name: string;
  logo: string;
  group: string;
  url: string;
  language?: string;
  country?: string;
}

export interface AppState {
  channels: Channel[];
  filteredChannels: Channel[];
  loading: boolean;
  error: string | null;
  selectedChannel: Channel | null;
  searchQuery: string;
  activeCategory: string;
}

export interface GeminiRecommendation {
  channelId: string;
  reason: string;
}
