import type { Track } from './types';

interface SoundCloudOEmbed {
  title?: string;
  author_name?: string;
  author_url?: string;
  thumbnail_url?: string;
  html?: string;
  provider_name?: string;
}

function validatedSoundCloudUrl(raw: string): URL {
  let url: URL;
  try { url = new URL(raw.trim()); } catch { throw new Error('Введите полную ссылку SoundCloud.'); }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== 'https:' || !(host === 'soundcloud.com' || host.endsWith('.soundcloud.com')) || url.username || url.password) {
    throw new Error('Поддерживаются только публичные HTTPS-ссылки SoundCloud.');
  }
  if (url.pathname === '/' || url.pathname.length < 2) throw new Error('Ссылка должна вести на трек, плейлист или профиль.');
  url.hash = '';
  return url;
}

function coverAtSize(value?: string, size = 't500x500') {
  if (!value) return undefined;
  return value.replace(/-(?:large|t\d+x\d+)(?=\.(?:jpg|jpeg|png|webp)(?:\?|$))/, `-${size}`);
}

/**
 * Resolves public SoundCloud URLs through SoundCloud's official oEmbed endpoint.
 * This is link/embed mode: it does not extract or download protected audio.
 */
export async function importSoundCloudLink(raw: string): Promise<Track> {
  const url = validatedSoundCloudUrl(raw);
  const endpoint = new URL('https://soundcloud.com/oembed');
  endpoint.searchParams.set('format', 'json');
  endpoint.searchParams.set('url', url.toString());
  endpoint.searchParams.set('maxheight', '450');
  endpoint.searchParams.set('maxwidth', '640');

  let response: Response;
  try {
    response = await fetch(endpoint, { credentials: 'omit', signal: AbortSignal.timeout(9000) });
  } catch (error) {
    if ((error as Error).name === 'TimeoutError' || (error as Error).name === 'AbortError') throw new Error('SoundCloud не ответил вовремя. Проверьте соединение и повторите.');
    throw new Error('Не удалось связаться с SoundCloud. Проверьте соединение.');
  }
  if (!response.ok) throw new Error(response.status === 404 ? 'SoundCloud не нашёл такую публичную страницу.' : `SoundCloud ответил с ошибкой (${response.status}).`);

  let data: SoundCloudOEmbed;
  try { data = await response.json() as SoundCloudOEmbed; }
  catch { throw new Error('SoundCloud вернул некорректные данные.'); }
  if (data.provider_name && !/soundcloud/i.test(data.provider_name)) throw new Error('Ссылка не принадлежит SoundCloud.');
  const iframeSrc = data.html?.match(/<iframe[^>]+src=["']([^"']+)["']/i)?.[1];
  let embed: URL;
  try {
    embed = iframeSrc ? new URL(iframeSrc) : new URL('https://w.soundcloud.com/player/');
  } catch { throw new Error('SoundCloud вернул некорректный плеер.'); }
  if (embed.hostname !== 'w.soundcloud.com' || embed.protocol !== 'https:') throw new Error('SoundCloud вернул неподдерживаемый адрес плеера.');
  if (!embed.searchParams.has('url')) embed.searchParams.set('url', url.toString());
  embed.searchParams.set('auto_play', 'true');
  embed.searchParams.set('hide_related', 'true');
  embed.searchParams.set('show_comments', 'false');
  embed.searchParams.set('show_user', 'true');
  embed.searchParams.set('visual', 'false');
  embed.searchParams.set('show_artwork', 'false');

  const canonical = url.toString();
  const titleRaw = (data.title || 'Публикация SoundCloud').trim();
  const artist = (data.author_name || 'SoundCloud').trim();
  const suffix = ` by ${artist}`;
  const title = titleRaw.toLowerCase().endsWith(suffix.toLowerCase()) ? titleRaw.slice(0, -suffix.length).trim() : titleRaw;
  const cover = coverAtSize(data.thumbnail_url, 't300x300');
  const coverLg = coverAtSize(data.thumbnail_url, 't500x500') || data.thumbnail_url;
  return {
    id: `link:${canonical}`,
    src: 'soundcloud',
    title,
    artist,
    cover,
    coverSm: coverAtSize(data.thumbnail_url, 't120x120') || cover,
    coverLg,
    embed: embed.toString(),
    url: canonical,
    codec: 'SoundCloud widget',
  };
}
