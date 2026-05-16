import { NextRequest, NextResponse } from 'next/server';
import { getRecommendations, getTrackInfo, extractTrackId, getArtistInfo } from '@/lib/spotify';
import { getAISuggestions } from '@/lib/ai';

const normalizeTrackName = (name: string) => {
  return name
    .toLowerCase()
    .split(' - ')[0] // Handle "Song Name - Artist Name" or "Song Name - Remix"
    .replace(/\(.*\)|\[.*\]/g, '') // Remove parentheses and brackets content
    .replace(/slowed|reverb|lofi|cover|remix|instrumental|edit|version/gi, '') // Remove keywords
    .trim();
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const trackIdOrUrl = searchParams.get('trackId');

  if (!trackIdOrUrl) {
    return NextResponse.json({ error: 'Track ID or URL is required' }, { status: 400 });
  }

  let trackId = trackIdOrUrl;
  if (trackIdOrUrl.includes('spotify.com')) {
    trackId = extractTrackId(trackIdOrUrl) || trackIdOrUrl;
  }

  try {
    const seedTrack = await getTrackInfo(trackId);

    if (!seedTrack) {
      return NextResponse.json({ error: `Track not found (ID: ${trackId}). Please check the link.` }, { status: 404 });
    }

    const artistId = seedTrack.artists[0]?.id;
    const artistName = seedTrack.artists[0]?.name;
    console.log(`API Route - Seed Track: ${seedTrack.name}, Artist: ${artistName}, ID: ${trackId}`);
    
    // Fetch AI suggestions and Spotify data in parallel
    const [artistInfo, aiSuggestions] = await Promise.all([
      getArtistInfo(artistId),
      getAISuggestions(seedTrack.name, artistName),
    ]);

    // Now fetch recommendations using AI results if available
    const recommendations = await getRecommendations(trackId, artistName, seedTrack.name, artistId, aiSuggestions);

    console.log(`API Route - Artist Genres: ${artistInfo?.genres?.join(', ') || 'None'}`);
    console.log(`API Route - AI Influenced: ${!!aiSuggestions}`);
    console.log(`API Route - Recommendations Count: ${recommendations?.length || 0}`);

    const genre = artistInfo?.genres?.[0] || 'Unknown Genre';

    const normalizedSeedName = normalizeTrackName(seedTrack.name);
    const seenNormalizedNames = new Set([normalizedSeedName]);

    const formattedRecommendations = recommendations
      .filter((track: any) => {
        const normalizedName = normalizeTrackName(track.name);
        const isDuplicate = seenNormalizedNames.has(normalizedName);
        if (isDuplicate) {
          console.log(`Filtering duplicate/version: ${track.name} (normalized: ${normalizedName})`);
          return false;
        }
        
        seenNormalizedNames.add(normalizedName);
        return true;
      })
      .map((track: any) => {
        // Calculate a pseudo-realistic match score with more variance
        const popDiff = Math.abs((track.popularity || 50) - (seedTrack.popularity || 50));
        const baseScore = 95 - (popDiff * 0.4) - (Math.random() * 8);
        const matchScore = Math.max(65, Math.min(98, baseScore));

        return {
          id: track.id,
          name: track.name,
          artist: track.artists.map((a: any) => a.name).join(', '),
          album: track.album.name,
          image: track.album.images[0]?.url,
          url: track.external_urls.spotify,
          uri: track.uri,
          preview: track.preview_url,
          matchScore: Math.round(matchScore),
        };
      });

    return NextResponse.json({
      seedTrack: {
        id: seedTrack.id,
        name: seedTrack.name,
        artist: seedTrack.artists.map((a: any) => a.name).join(', '),
        image: seedTrack.album.images[0]?.url,
        url: seedTrack.external_urls.spotify,
        uri: seedTrack.uri,
        genre: genre,
        aiGenre: aiSuggestions?.mainGenre,
        aiSubGenre: aiSuggestions?.subGenre,
        popularity: seedTrack.popularity,
      },
      recommendations: formattedRecommendations,
    });
  } catch (error) {
    console.error('Recommendations API error:', error);
    return NextResponse.json({ error: 'Failed to fetch recommendations' }, { status: 500 });
  }
}
