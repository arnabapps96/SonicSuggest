import SpotifyWebApi from 'spotify-web-api-node';

const client_id = process.env.SPOTIFY_CLIENT_ID;
const client_secret = process.env.SPOTIFY_CLIENT_SECRET;
const refresh_token = process.env.SPOTIFY_REFRESH_TOKEN;

const spotifyApi = new SpotifyWebApi({
  clientId: client_id,
  clientSecret: client_secret,
  refreshToken: refresh_token,
});

export const getAccessToken = async () => {
  try {
    console.log('Refreshing access token...');
    const data = await spotifyApi.refreshAccessToken();
    const token = data.body['access_token'];
    console.log('Access token refreshed successfully');
    return token;
  } catch (error: any) {
    console.error('Error refreshing access token:', error.message || error);
    if (error.body) console.error('Error body:', error.body);
    return null;
  }
};

export const getCurrentlyPlaying = async () => {
  const accessToken = await getAccessToken();
  if (!accessToken) return null;

  spotifyApi.setAccessToken(accessToken);

  try {
    const response = await spotifyApi.getMyCurrentPlayingTrack();
    return response.body;
  } catch (error) {
    console.error('Error getting currently playing track:', error);
    return null;
  }
};

export const getRecommendations = async (
  seedTrackId: string, 
  seedArtistName?: string, 
  seedTrackName?: string, 
  artistId?: string,
  aiSuggestions?: { relatedArtists: string[], genres: string[] } | null
) => {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    console.error('getRecommendations: No access token');
    return [];
  }

  const headers = { Authorization: `Bearer ${accessToken}` };
  const allTracks: any[] = [];

  // 1. Try Recommendations API with seed_tracks
  try {
    const res = await fetch(`https://api.spotify.com/v1/recommendations?seed_tracks=${seedTrackId}&limit=12`, { headers });
    if (res.ok) {
      const data = await res.json();
      if (data.tracks?.length > 0) return data.tracks;
    }
  } catch (e) {}

  // 2. Try AI-driven search (SMART FALLBACK)
  if (aiSuggestions?.relatedArtists?.length) {
    console.log('Using AI suggestions for search...');
    try {
      for (const aiArtist of aiSuggestions.relatedArtists.slice(0, 3)) {
        const query = encodeURIComponent(`artist:"${aiArtist}"`);
        const res = await fetch(`https://api.spotify.com/v1/search?q=${query}&type=track&limit=5`, { headers });
        if (res.ok) {
          const data = await res.json();
          if (data.tracks?.items) allTracks.push(...data.tracks.items);
        }
      }
      if (allTracks.length > 0) return allTracks;
    } catch (e) {}
  }

  // 3. Try Recommendations API with seed_artists
  if (artistId) {
    try {
      const res = await fetch(`https://api.spotify.com/v1/recommendations?seed_artists=${artistId}&limit=12`, { headers });
      if (res.ok) {
        const data = await res.json();
        if (data.tracks?.length > 0) return data.tracks;
      }
    } catch (e) {}
  }

  console.log('Falling back to basic search...');

  // 4. Basic search as last resort
  if (seedArtistName) {
    try {
      const query = encodeURIComponent(`artist:"${seedArtistName}"`);
      const res1 = await fetch(`https://api.spotify.com/v1/search?q=${query}&type=track&limit=10`, { headers });
      if (res1.ok) {
        const data1 = await res1.json();
        if (data1.tracks?.items) allTracks.push(...data1.tracks.items);
      }
      if (allTracks.length > 0) return allTracks;
    } catch (e) {}
  }

  return [];
};

export const getArtistInfo = async (artistId: string) => {
  const accessToken = await getAccessToken();
  if (!accessToken) return null;

  spotifyApi.setAccessToken(accessToken);

  try {
    const response = await spotifyApi.getArtist(artistId);
    return response.body;
  } catch (error) {
    console.error('Error getting artist info:', error);
    return null;
  }
};

export const getTrackInfo = async (trackId: string) => {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    console.error('No access token');
    return null;
  }

  spotifyApi.setAccessToken(accessToken);

  try {
    console.log('Fetching track info for:', trackId);
    const response = await spotifyApi.getTrack(trackId);
    return response.body;
  } catch (error) {
    console.error('Error getting track info:', error);
    return null;
  }
};

export const extractTrackId = (url: string) => {
  try {
    // Handle URL format
    const urlRegex = /track\/([a-zA-Z0-9]+)/;
    const urlMatch = url.match(urlRegex);
    if (urlMatch) return urlMatch[1];

    // Handle URI format
    const uriRegex = /track:([a-zA-Z0-9]+)/;
    const uriMatch = url.match(uriRegex);
    if (uriMatch) return uriMatch[1];

    return null;
  } catch {
    return null;
  }
};
