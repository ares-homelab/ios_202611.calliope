import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { swatch } from '../../../../components/art';
import { ArtPicker } from '../../../../components/artpicker';
import { Collection } from '../../../../components/collection';
import { AlbumTile, SimilarTile, SongRow } from '../../../../components/music';
import { RemoveSheet } from '../../../../components/trash';
import { SectionHead, useUi } from '../../../../components/ui';
import { useArtist, useArtistPage, useSimilarArtists } from '../../../../data';
import { count } from '../../../../format';
import { nd, type Album, type Song } from '../../../../navidrome';
import { playSongs } from '../../../../play';
import { useResource } from '../../../../store';
import { F, fs, S, useTheme } from '../../../../theme';
import { Marquee } from '../../../../components/marquee';

const single = (a: Album) => (a.releaseTypes?.length ? a.releaseTypes.some((t) => /single|ep/i.test(t)) : (a.songCount ?? 0) <= 3);

export default function ArtistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const u = useUi();
  const res = useArtist(id);
  const page = useArtistPage(id);
  const similar = useSimilarArtists(id);
  const a = res.data;
  const albums = a?.album ?? [];
  const songs = useResource(`nd/artistsongs/${id}/${albums.length}`, async () => (await Promise.all(albums.map((x) => nd.album(x.id)))).flatMap((x) => x.song ?? []));
  const [picking, setPicking] = useState(false);
  const [removing, setRemoving] = useState(false);
  const { width } = useWindowDimensions();
  const size = Math.floor((width - S.page * 2 - 14) / 2);
  const all = songs.data ?? [];
  const top = (page.data?.top ?? []).map((t) => all.find((s) => s.id === t)).filter((s): s is Song => !!s).slice(0, 5);
  const image = nd.coverUrl(`ar-${id}${page.data?.image ? `_${page.data.image}` : ''}`, 1000);
  const ctx = { kind: 'artist' as const, id, title: a?.name ?? '', coverArt: a?.coverArt };
  const groups: [string, Album[]][] = [
    ['albums', albums.filter((x) => !single(x))],
    ['singles and eps', albums.filter(single)],
  ];
  const banner = (
    <View style={{ marginHorizontal: -S.page, marginTop: -8, height: Math.round(width * 0.85), backgroundColor: swatch(id), justifyContent: 'flex-end' }}>
      {image ? <Image source={{ uri: image }} cachePolicy="disk" contentFit="cover" transition={160} style={{ position: 'absolute', inset: 0 }} /> : null}
      <View style={{ position: 'absolute', inset: 0, experimental_backgroundImage: `linear-gradient(to bottom, ${c.bg}00 45%, ${c.bg}CC 80%, ${c.bg} 100%)` }} />
      <View style={{ paddingHorizontal: S.page, gap: 2 }}>
        <Marquee accessibilityRole="header" style={{ fontFamily: F.black, fontSize: fs(34), color: c.text }}>{a?.name ?? ''}</Marquee>
        {a ? <Text style={u.muted}>{`${count(albums.length, 'release')} · ${songs.data ? count(all.length, 'song') : '… songs'} on ares`}</Text> : null}
      </View>
    </View>
  );
  return (
    <>
      <Collection
        ctx={ctx}
        title={a?.name ?? ''}
        banner={banner}
        menu={[{ icon: 'artist', label: 'choose picture', onPress: () => setPicking(true) }, { icon: 'trash', label: 'remove from ares', warn: true, onPress: () => setRemoving(true) }]}
        songs={all}
        sections={[]}
        loading={res.loading}
        error={res.error}
        refresh={() => {
          res.refresh();
          page.refresh();
          similar.refresh();
        }}
      >
        {top.length ? (
          <View>
            <SectionHead title="top songs" />
            {top.map((s, i) => (
              <SongRow key={s.id} s={s} art onPress={() => playSongs(top, i, ctx)} />
            ))}
          </View>
        ) : null}
        {groups.map(([title, list]) =>
          list.length ? (
            <View key={title} style={{ gap: 10 }}>
              <SectionHead title={title} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'space-between' }}>
                {list.map((x) => (
                  <AlbumTile key={x.id} a={x} size={size} />
                ))}
              </View>
            </View>
          ) : null,
        )}
        {similar.data?.artists.length ? (
          <View style={{ gap: 10 }}>
            <SectionHead title="similar artists" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.page }} contentContainerStyle={{ paddingHorizontal: S.page, gap: 12 }}>
              {similar.data.artists.map((x) => (
                <SimilarTile key={x.id ?? x.name} a={x} />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </Collection>
      <ArtPicker kind="artist" id={id} title={a?.name ?? ''} open={picking} onClose={() => setPicking(false)} onDone={() => [0, 3000].forEach((ms) => setTimeout(page.refresh, ms))} />
      <RemoveSheet target={removing ? { kind: 'artist', ref: id, title: a?.name ?? '' } : null} onClose={() => setRemoving(false)} onDone={router.back} />
    </>
  );
}
