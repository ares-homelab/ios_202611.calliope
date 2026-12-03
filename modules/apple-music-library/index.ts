import { requireOptionalNativeModule } from 'expo';

export type Access = 'granted' | 'denied' | 'undetermined';
/** a playlist or folder from the on-device apple music library; parent is the folder's id or '' */
export type LibraryPlaylist = { id: string; name: string; folder: boolean; parent: string; count: number };
export type LibrarySong = { title: string; artist: string; album: string; duration: number };

type Native = {
  access(): Access;
  requestAccess(): Promise<Access>;
  playlists(): Promise<LibraryPlaylist[]>;
  songs(id: string): Promise<LibrarySong[]>;
};

/** null in a build made before this module existed (the screen then asks for the new build) */
export default requireOptionalNativeModule<Native>('AppleMusicLibrary');
