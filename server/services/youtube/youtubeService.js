const env = require('../../config/env');

function buildFallbackSearchItem({ query, type = 'video', language = 'English', relevance = '' }) {
  const encoded = encodeURIComponent(query);
  let url = `https://www.youtube.com/results?search_query=${encoded}`;
  if (type === 'playlist') url += '&sp=EgIQAw%253D%253D';
  if (type === 'channel') url += '&sp=EgIQAg%253D%253D';

  return {
    title: `Search YouTube: "${query}"`,
    channelName: 'YouTube Search',
    thumbnail: '',
    url,
    type: 'search',
    language,
    description:
      relevance || 'Direct YouTube search link (configure YOUTUBE_API_KEY in server/.env for live thumbnails).',
    isFallback: true,
  };
}

/**
 * Search YouTube Data API v3 for real videos, playlists, or channels.
 * Never fabricates URLs/thumbnails — falls back to a real YouTube search link if API is unavailable.
 */
async function searchYouTubeResources(queries = [], language = 'English') {
  const cleanQueries = (Array.isArray(queries) ? queries : [])
    .filter((q) => q && q.query)
    .slice(0, 3);

  if (!cleanQueries.length) return [];

  if (!env.youtubeApiKey || !env.youtubeApiKey.trim()) {
    return cleanQueries.map((q) =>
      buildFallbackSearchItem({
        query: q.query,
        type: q.type || 'video',
        language,
        relevance: q.relevance,
      })
    );
  }

  const relevanceLang = /hindi|hinglish/i.test(language) ? 'hi' : 'en';
  const results = [];

  for (const item of cleanQueries) {
    const type = ['video', 'playlist', 'channel'].includes(item.type) ? item.type : 'video';
    const params = new URLSearchParams({
      part: 'snippet',
      q: item.query,
      type,
      maxResults: '2',
      relevanceLanguage: relevanceLang,
      safeSearch: 'moderate',
      key: env.youtubeApiKey.trim(),
    });

    try {
      const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params.toString()}`);
      if (!res.ok) {
        results.push(
          buildFallbackSearchItem({
            query: item.query,
            type,
            language,
            relevance: item.relevance,
          })
        );
        continue;
      }

      const data = await res.json();
      const items = Array.isArray(data.items) ? data.items : [];
      if (!items.length) {
        results.push(
          buildFallbackSearchItem({
            query: item.query,
            type,
            language,
            relevance: item.relevance,
          })
        );
        continue;
      }

      for (const yt of items) {
        const idObj = yt.id || {};
        const snippet = yt.snippet || {};
        let url = '';
        let resolvedType = type;

        if (idObj.videoId) {
          url = `https://www.youtube.com/watch?v=${idObj.videoId}`;
          resolvedType = 'video';
        } else if (idObj.playlistId) {
          url = `https://www.youtube.com/playlist?list=${idObj.playlistId}`;
          resolvedType = 'playlist';
        } else if (idObj.channelId) {
          url = `https://www.youtube.com/channel/${idObj.channelId}`;
          resolvedType = 'channel';
        }

        if (!url) continue;

        results.push({
          title: snippet.title || item.query,
          channelName: snippet.channelTitle || 'YouTube',
          thumbnail: snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || '',
          url,
          type: resolvedType,
          language,
          description: item.relevance || snippet.description?.slice(0, 120) || '',
          isFallback: false,
        });
      }
    } catch {
      results.push(
        buildFallbackSearchItem({
          query: item.query,
          type,
          language,
          relevance: item.relevance,
        })
      );
    }
  }

  return results;
}

module.exports = { searchYouTubeResources, buildFallbackSearchItem };
