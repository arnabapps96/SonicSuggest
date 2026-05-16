import { NextResponse } from 'next/server';
import { getCurrentlyPlaying } from '@/lib/spotify';

export async function GET() {
  try {
    const playback = await getCurrentlyPlaying();
    
    if (!playback || !playback.item) {
      return NextResponse.json({ is_playing: false });
    }

    const item = playback.item as any;
    console.log('Currently playing:', item.name, '(', item.id, ')');

    return NextResponse.json({
      is_playing: playback.is_playing,
      track: {
        id: item.id,
        name: item.name,
        artist: item.artists.map((a: any) => a.name).join(', '),
        album: item.album.name,
        image: item.album.images[0]?.url,
        url: item.external_urls.spotify,
        uri: item.uri,
      }
    });
  } catch (error) {
    console.error('Playback API error:', error);
    return NextResponse.json({ error: 'Failed to fetch playback' }, { status: 500 });
  }
}
