import { useMemo, useState } from 'react';
import { LuChevronLeft, LuClock3, LuFolderPlus, LuHeart, LuListMusic, LuPlay, LuShuffle, LuTrash2, LuLink2, LuPencil, LuMicVocal, LuDisc3 } from 'react-icons/lu';
import { cn } from '@/lib/cn';
import { plural, tkey } from '@/lib/format';
import { createPlaylist, deletePlaylist, renamePlaylist, removeFromPlaylist, removeImportedLink, useLib } from '@/lib/library';
import { playList, player } from '@/lib/player';
import { tap } from '@/lib/settings';
import { showToast } from '@/lib/toast';
import type { Track } from '@/lib/types';
import { Cover } from '@/components/Cover';
import { Empty, ScreenHeader } from '@/components/Section';
import { TrackRow } from '@/components/TrackRow';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/controls';

type View = 'favs' | 'lists' | 'recent' | 'saved' | 'artists' | 'albums';

function PlayAll({ list }: { list: Track[] }) {
  if (!list.length) return null;
  return (
    <div className="mb-3 flex gap-2.5">
      <Button variant="solid" className="flex-1" onClick={() => playList(list, 0)}><LuPlay size={17} className="fill-current" />Слушать</Button>
      <Button variant="glass" className="flex-1" onClick={() => { player.set({ shuffle: true }); playList(list, Math.floor(Math.random() * list.length)); }}><LuShuffle size={17} />Вперемешку</Button>
    </div>
  );
}

function List({ list, onRemove }: { list: Track[]; onRemove?: (t: Track) => void }) {
  return (
    <div className="-mx-2">
      {list.map((t, i) => (
        <div key={tkey(t)} className="cv-auto">
          <TrackRow
            track={t} onPlay={() => playList(list, i)}
            trailing={onRemove && <button type="button" aria-label="Убрать из списка" onClick={() => onRemove(t)} className="press grid size-10 place-items-center rounded-full text-faint hover:text-danger"><LuTrash2 size={18} /></button>}
          />
        </div>
      ))}
    </div>
  );
}

export function Library() {
  const favs = useLib(s => s.favs), lists = useLib(s => s.playlists), recent = useLib(s => s.recent);
  const imported = useLib(s => s.imported);
  const tracks = useMemo(() => Array.from(new Map<string, Track>([...favs, ...recent, ...imported, ...lists.flatMap(list => list.tracks)].map(track => [tkey(track), track] as const)).values()), [favs, recent, imported, lists]);
  const artists = useMemo(() => {
    const groups = new Map<string, Track[]>();
    for (const track of tracks) { const name = (track.artist || '').trim(); if (name) groups.set(name, [...(groups.get(name) || []), track]); }
    return [...groups.entries()].map(([name, items]) => ({ name, tracks: items })).sort((a, b) => a.name.localeCompare(b.name));
  }, [tracks]);
  const albums = useMemo(() => {
    const groups = new Map<string, { name: string; artist: string; tracks: Track[] }>();
    for (const track of tracks) { const name = (track.album || '').trim(); if (!name) continue; const artist = (track.artist || 'Unknown').trim(); const key = `${artist}\u0000${name}`; const item: { name: string; artist: string; tracks: Track[] } = groups.get(key) || { name, artist, tracks: [] }; item.tracks.push(track); groups.set(key, item); }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [tracks]);
  const [view, setView] = useState<View>('favs');
  const [open, setOpen] = useState<string | null>(null);
  const pl = lists.find(p => p.id === open);

  const newList = () => {
    const name = window.prompt('Название плейлиста');
    if (name === null) return;
    const p = createPlaylist(name);
    tap('success'); showToast(`Плейлист «${p.name}» создан`, 'ok'); setOpen(p.id);
  };

  return (
    <div className="scroll h-full pb-[calc(var(--dock)+var(--mini-h)+28px)] md:pb-[calc(var(--mini-h)+40px)]">
      {pl ? (
        <>
          <ScreenHeader
            title={pl.name} subtitle={`${pl.tracks.length} ${plural(pl.tracks.length, 'трек', 'трека', 'треков')}`}
            right={<Button variant="glass" size="icon" aria-label="Назад" onClick={() => setOpen(null)}><LuChevronLeft size={22} /></Button>}
          />
          <div className="px-5">
            <PlayAll list={pl.tracks} />
            {pl.tracks.length ? <List list={pl.tracks} onRemove={t => removeFromPlaylist(pl.id, t)} /> : <Empty icon={<LuListMusic />} title="Плейлист пуст" text="Откройте «⋯» у любого трека и выберите «В плейлист»." />}
            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="glass" size="sm" onClick={() => { const name = window.prompt('Новое название плейлиста', pl.name); if (name !== null && name.trim()) { renamePlaylist(pl.id, name); showToast('Название обновлено', 'ok'); } }}><LuPencil size={16} />Переименовать</Button>
              <Button variant="danger" size="sm" onClick={() => { if (window.confirm(`Удалить плейлист «${pl.name}»?`)) { deletePlaylist(pl.id); setOpen(null); } }}><LuTrash2 size={16} />Удалить плейлист</Button>
            </div>
          </div>
        </>
      ) : (
        <>
          <ScreenHeader title="Коллекция" />
          <div className="px-5">
            <div className="mb-4 overflow-x-auto">
              <Segmented<View>
                className="min-w-[620px]" label="Раздел" value={view} onChange={setView}
                options={[{ id: 'favs', label: <><LuHeart size={15} />Любимое</> }, { id: 'lists', label: <><LuListMusic size={15} />Плейлисты</> }, { id: 'recent', label: <><LuClock3 size={15} />История</> }, { id: 'saved', label: <><LuLink2 size={15} />Ссылки</> }, { id: 'artists', label: <><LuMicVocal size={15} />Исполнители</> }, { id: 'albums', label: <><LuDisc3 size={15} />Альбомы</> }]}
              />
            </div>
            {view === 'favs' && (favs.length ? <><PlayAll list={favs} /><List list={favs} /></> : <Empty icon={<LuHeart />} title="Здесь появятся любимые треки" text="Нажмите на сердечко рядом с треком — он сохранится в вашей локальной коллекции." />)}
            {view === 'recent' && (recent.length ? <List list={recent} /> : <Empty icon={<LuClock3 />} title="История пуста" text="Всё, что вы слушаете, появится здесь." />)}
            {view === 'saved' && (imported.length ? <List list={imported} onRemove={removeImportedLink} /> : <Empty icon={<LuLink2 />} title="Сохранённых ссылок пока нет" text="Добавляйте публичные ссылки SoundCloud на главной или в поиске." />)}
            {view === 'artists' && (artists.length ? <div className="grid grid-cols-1 gap-2 md:grid-cols-2">{artists.map(item => <button key={item.name} type="button" onClick={() => playList(item.tracks, 0)} className="press glass flex min-w-0 items-center gap-3 rounded-2xl p-2.5 text-left"><Cover track={item.tracks[0]} size="sm" className="size-12 shrink-0 rounded-full" /><span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-semibold">{item.name}</span><span className="block text-[12px] text-muted">{item.tracks.length} сохранённых записей</span></span><LuPlay size={17} className="mr-2 shrink-0 text-accent" /></button>)}</div> : <Empty icon={<LuMicVocal />} title="Исполнители появятся здесь" text="Они формируются автоматически из любимых, сохранённых и недавно прослушанных треков." />)}
            {view === 'albums' && (albums.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{albums.map(item => <button key={`${item.artist}:${item.name}`} type="button" onClick={() => playList(item.tracks, 0)} className="press min-w-0 text-left"><Cover track={item.tracks[0]} size="md" className="w-full rounded-[22px]" /><span className="mt-2 block truncate px-1 text-[14px] font-semibold">{item.name}</span><span className="block truncate px-1 text-[12px] text-muted">{item.artist}</span></button>)}</div> : <Empty icon={<LuDisc3 />} title="Альбомы появятся здесь" text="Альбомы группируются, когда SoundCloud передаёт эти данные в метаданных треков." />)}
            {view === 'lists' && (
              <>
                <button type="button" onClick={newList} className="press glass mb-4 flex h-16 w-full items-center gap-3 rounded-3xl px-4 text-left font-semibold">
                  <span className="grid size-10 place-items-center rounded-2xl bg-accent text-on-accent"><LuFolderPlus size={20} /></span>Новый плейлист
                </button>
                {lists.length === 0 && <Empty icon={<LuListMusic />} title="Плейлистов пока нет" text="Создайте первый и собирайте любимые треки из любых источников." />}
                <div className="grid grid-cols-2 gap-4">
                  {lists.map(p => (
                    <button key={p.id} type="button" onClick={() => setOpen(p.id)} className="press text-left">
                      <span className={cn('relative block overflow-hidden rounded-[26px]', 'shadow-[0_14px_34px_-14px_rgba(0,0,0,.6)]')}>
                        {p.tracks[0] ? <Cover track={p.tracks[0]} size="md" className="w-full" /> : <span className="cover glass grid place-items-center text-accent"><LuListMusic size={34} /></span>}
                      </span>
                      <span className="mt-2 block truncate px-1 text-[15px] font-semibold">{p.name}</span>
                      <span className="block px-1 text-[13px] text-muted">{p.tracks.length} {plural(p.tracks.length, 'трек', 'трека', 'треков')}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
