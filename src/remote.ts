import { requireOptionalNativeModule } from 'expo';

type Remote = {
  setModes(shuffle: boolean, repeat: string): void;
  addListener(event: 'onCommand', fn: (e: unknown) => void): { remove(): void };
};

/** next, previous, shuffle and repeat from the lock screen and carplay (modules/remote-commands); null on builds without it */
export const remote = requireOptionalNativeModule<Remote>('RemoteCommands');
