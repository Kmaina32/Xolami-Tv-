
import { Channel } from '../types';

export const fetchAndParseM3U = async (url: string): Promise<Channel[]> => {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch playlist');
    const text = await response.text();
    
    const lines = text.split('\n');
    const channels: Channel[] = [];
    let currentChannel: Partial<Channel> = {};

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      if (line.startsWith('#EXTINF:')) {
        // Parse metadata
        const info = line.split('#EXTINF:')[1];
        
        // Extract channel name (usually after the last comma)
        const nameMatch = info.match(/,(.*)$/);
        const name = nameMatch ? nameMatch[1].trim() : 'Unknown Channel';

        // Extract attributes like tvg-logo, group-title
        const logoMatch = info.match(/tvg-logo="([^"]*)"/);
        const groupMatch = info.match(/group-title="([^"]*)"/);
        const idMatch = info.match(/tvg-id="([^"]*)"/);

        currentChannel = {
          id: idMatch ? idMatch[1] : Math.random().toString(36).substr(2, 9),
          name: name,
          logo: logoMatch ? logoMatch[1] : `https://picsum.photos/seed/${name}/200/200`,
          group: groupMatch ? groupMatch[1] : 'Uncategorized',
        };
      } else if (line.startsWith('http')) {
        // This is the stream URL
        if (currentChannel.name) {
          channels.push({
            ...currentChannel,
            url: line,
          } as Channel);
          currentChannel = {};
        }
      }
    }

    return channels;
  } catch (error) {
    console.error('Error parsing M3U:', error);
    throw error;
  }
};
