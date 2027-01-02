import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ArtPicker } from '../../../../components/artpicker';
import { Collection } from '../../../../components/collection';
import { RemoveSheet } from '../../../../components/trash';
import { useAlbum } from '../../../../data';
import { albumContext } from '../../../../play';

export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const res = useAlbum(id);
  const a = res.data;
  const [picking, setPicking] = useState(false);
  const [removing, setRemoving] = useState(false);
  const meta = [a?.genre, a?.year, 'on ares'].filter(Boolean).join(' · ');
  return (
    <>
      <Collection
        ctx={a ? albumContext(a) : { kind: 'album', id, title: '' }}
        title={a?.name ?? ''}
        sub={a?.artist}
        meta={a ? meta : undefined}
        art={a?.coverArt}
        menu={[{ icon: 'find', label: 'find this album', onPress: () => router.navigate({ pathname: '/search', params: { q: a?.name ?? '', kind: 'music', at: String(Date.now()) } }) }, { icon: 'album', label: 'choose cover', onPress: () => setPicking(true) }, { icon: 'trash', label: 'remove from ares', warn: true, onPress: () => setRemoving(true) }]}
        songs={a?.song ?? []}
        numbered
        loading={res.loading}
        error={res.error}
        refresh={res.refresh}
        findOn={() => router.navigate({ pathname: '/search', params: { q: a?.name ?? '', kind: 'music', at: String(Date.now()) } })}
      />
      <ArtPicker kind="album" id={id} title={a?.name ?? ''} open={picking} onClose={() => setPicking(false)} onDone={() => [1500, 5000].forEach((ms) => setTimeout(res.refresh, ms))} />
      <RemoveSheet target={removing ? { kind: 'album', ref: id, title: a?.name ?? '' } : null} onClose={() => setRemoving(false)} onDone={router.back} />
    </>
  );
}
