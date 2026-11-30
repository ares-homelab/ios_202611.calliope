import { useLocalSearchParams } from 'expo-router';
import { Collection } from '../../../../components/collection';
import { usePlaylist, useStarred } from '../../../../data';
import { count, hm } from '../../../../format';
import { playlistMeta, playlistSections } from '../../../../playlists';

export default function PlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fav = id === 'favorites';
  const starred = useStarred();
  const pl = usePlaylist(fav ? '' : id);
  const res = fav ? starred : pl;
  const songs = (fav ? starred.data?.song : pl.data?.entry) ?? [];
  const title = fav ? 'favorites' : (pl.data?.name ?? '');
  const seconds = songs.reduce((a, s) => a + (s.duration ?? 0), 0);
  const meta = playlistMeta(pl.data?.comment);
  return (
    <Collection
      ctx={{ kind: 'playlist', id, title, coverArt: pl.data?.coverArt }}
      title={title}
      sub={fav ? 'songs you hearted' : (meta.note ?? (meta.folder ? `in ${meta.folder}` : undefined))}
      meta={`${count(songs.length, 'song')} · ${hm(seconds / 3600)}`}
      art={fav ? undefined : pl.data?.coverArt}
      songs={songs}
      sections={fav ? undefined : playlistSections(songs.map((s) => s.id), meta.sections)}
      loading={res.loading}
      error={res.error}
      refresh={res.refresh}
    />
  );
}
