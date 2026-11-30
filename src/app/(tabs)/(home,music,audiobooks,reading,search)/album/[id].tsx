import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ArtPicker } from '../../../../components/artpicker';
import { Collection } from '../../../../components/collection';
import { useAlbum } from '../../../../data';
import { albumContext } from '../../../../play';

export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const res = useAlbum(id);
  const a = res.data;
  const [picking, setPicking] = useState(false);
  const meta = [a?.genre, a?.year, 'on ares'].filter(Boolean).join(' · ');
  return (
    <>
      <Collection
        ctx={a ? albumContext(a) : { kind: 'album', id, title: '' }}
        title={a?.name ?? ''}
        sub={a?.artist}
        meta={a ? meta : undefined}
        art={a?.coverArt}
        menu={[{ icon: 'album', label: 'choose cover', onPress: () => setPicking(true) }]}
        songs={a?.song ?? []}
        numbered
        loading={res.loading}
        error={res.error}
        refresh={res.refresh}
      />
      <ArtPicker kind="album" id={id} title={a?.name ?? ''} open={picking} onClose={() => setPicking(false)} onDone={() => [1500, 5000].forEach((ms) => setTimeout(res.refresh, ms))} />
    </>
  );
}
