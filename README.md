# calliope

Mars's music, audiobook and reading app, talking to ares: music from navidrome, audiobooks (human recordings and ares's kokoro voice) with read-along text, and the reading system (Kindle progress through kosync, reading paths, stats, highlights, New Yorker issues). Built with Expo (SDK 57, Expo Router), iOS only.

## tabs

- home: your month so far (recap), recently played, top picks (continue an audiobook, daylist, time-of-day mixes, card of the day); account behind the avatar
- music: pinned (favorites, mixes, playlists), albums, artists, songs, downloaded; album, artist, playlist and mix pages
- audiobooks: the current book (kindle and listening progress side by side), ready to listen, tonight on ares (books ticked for the night voice)
- reading: chips now / paths / highlights / issues / library
- search: "your library" (music, audiobooks, books and highlights; stats while nothing is typed) or "find new" (tv, movies, music, books, comics and manga on open metadata: MusicBrainz, TVmaze, TMDB, Open Library / Hardcover, ComicVine, AniList, searched on return; add sends them to sonarr, radarr, lidarr, kapowarr, suwayomi, or for books gutenberg / standard ebooks and shelfmark, where add opens the book's editions: add one, or "let ares choose" (retried every 6 hours, up to 5 tries), and either way the book gets a vault note; the requests list shows how each one is doing; "pick release" on tv, movies and music lists what prowlarr finds and sends the one you choose to the import queue; each result says what ares already has or is getting, checked again at the tap)
- account > trash on ares: what was removed from ares in the last 30 days, with put back; comics and manga are removed from here. Albums, artists, audiobooks, books and fanfics have "remove from ares" in their own menu (it asks first, with the size)

Player (one for songs and books, mini player over the tab bar): background audio, lock screen and CarPlay (play/pause, next/previous, shuffle, repeat; the track and mode buttons and resuming with play come from the local module `modules/remote-commands`, which also wakes the audio session and keeps the app up while js acts; needs app 0.8.0), sleep timer, crossfade for songs, speed for books, smart shuffle, lyrics picked by ares (tags, then LRCLIB and lyrics.ovh; straight from the tags and LRCLIB when ares can't answer) with a line by line english translation (none for songs in english or portuguese) and "wrong lyrics", which drops that text for the song and takes the next one, queue, downloads for offline. The book player shows the text and follows the sentence being read (scrolling picks back up 3 s after you scroll yourself); the Aa panel sets text size (14–32), line spacing and the page (book colors, dark or aegean), saved for every book; notes (typed or voice, transcribed on ares) go to the book's vault highlights. Card of the day shows Familiar's calculated card, the card drawn in Familiar and the written interpretation (from Familiar's backup on ares). Local notifications: reading reminder, card of the day, New Yorker mondays, audiobook ready.

Long titles (songs, artists, albums, books, chapters) stay on one line and scroll when they don't fit, in the player, mini player and every list (`src/components/marquee.tsx`; ellipsis with Reduce Motion).

Offline, the app shows the last saved copy; status, pin, position and note changes wait and sync when ares answers.

Progress is shared with Familiar and the Kindle through ares (kosync): listening and reading positions carry the time they were taken, the most recent one wins, both when the app sends a spot (ares ignores an older one) and when a book or the reader opens. A paused book catches up when the app comes back to the foreground.

## connections

Account → connections:

- calliope api: address (default `http://ares:8087`, over Tailscale) and the bearer token (`TOKEN=` in `/srv/config/calliope/api.env` on ares)
- navidrome: address (default `http://ares:4533`), user and password; only a salted token is kept, never the password

Both live in the iPhone keychain (expo-secure-store). Plain http is allowed for `ares`, `*.ts.net` and local hosts (App Transport Security exceptions in `app.json`).

## ao3 links to the kindle

reading → library → "send an ao3 link to the kindle", or from any app's share sheet through a shortcut (the free Apple ID has no room for a share extension). The app posts the work to ares' AO3 queue (`POST /fanfic/queue`, `add`, or `update` for a work already fetched); `ao3fetch` fetches it into the fanfic library within 5 minutes and the kindle mirror delivers it. Offline, the request waits in the outbox.

Shortcut "send to kindle": receive URLs and text from the share sheet → URL Encode the shortcut input → Open URLs `calliope://send?url=<encoded text>`. Turn on "show in share sheet". Only work links count (`/works/N`, chapter and collection links too); series and author pages don't.

## apple music playlists

Account → import apple music playlists. The app reads the playlists in the Music app's library on this iPhone (MediaPlayer, `modules/apple-music-library`, permission "media & apple music"; no MusicKit, so it works with the free Apple ID), shown in their folders. Tick playlists, or a folder for everything in it, and import: each goes to `POST /applemusic/playlist?name=&folder=` and ares creates it in navidrome with the same name and order, filed under its Apple Music folder (`folder: a / b` in the playlist comment, the convention in `src/playlists.ts`). Songs navidrome doesn't have yet wait on ares and are appended as they arrive; the screen shows how many are waiting (`GET /applemusic/playlists`). A playlist already imported is left as it is (it only gets its folder if it had none). Playlists show up only when the Music app has them on the phone (Sync Library on). Native code: needs app 0.6.0 or later.

## updates, build and install

- JS changes ship over the air: merging to `main` runs `checks.yml`, then `ota.yml` publishes an EAS update on channel `production` (runtimeVersion = app version). The app checks on launch and when it comes to the foreground and applies the update when it goes to the background.
- Native changes need a new version in `app.json` and a build: `build-ios.yml` (manual run or a `v*` tag) builds an unsigned `Calliope.ipa` and publishes the release `latest`; on ares `~/ares/host/calliope/app-install.sh` downloads it and installs it with marsign (free Apple ID, re-signed daily).

## development

```bash
npm ci
npx tsc --noEmit
npx expo lint
npx expo export --platform ios   # what checks.yml runs
```

App icon: asteroid 22 kalliope and its moon linus, drawn in `assets/icon.svg`; `scripts/icons.py` renders `icon.png`, `icon-dark.png`, `icon-tinted.png` and `splash.png` from it (command in its docstring).
