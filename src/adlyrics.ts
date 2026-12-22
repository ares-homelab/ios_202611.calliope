/** a release group's ad in the lyrics tag (one short line with a url), not lyrics */
export const adLyrics = (lines: { value: string }[]) =>
  lines.length <= 2 && lines.map((x) => x.value).join(' ').length < 300 && /https?:\/\/|www\.|t\.me\/|\.(com|net|org|ru|me|io)\b/i.test(lines.map((x) => x.value).join(' '));
