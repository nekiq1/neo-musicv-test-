import { useState, type FormEvent } from 'react';
import { LuExternalLink, LuLink2, LuLoaderCircle } from 'react-icons/lu';
import { addImportedLink } from '@/lib/library';
import { playList } from '@/lib/player';
import { importSoundCloudLink } from '@/lib/soundcloud';
import { showToast } from '@/lib/toast';
import { openNow } from '@/lib/ui';
import { Button } from './ui/button';

export function LinkImport({ compact = false }: { compact?: boolean }) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const track = await importSoundCloudLink(value);
      addImportedLink(track);
      setValue('');
      playList([track], 0);
      openNow();
      showToast('Ссылка сохранена в коллекции', 'ok');
    } catch (e) {
      setError((e as Error).message || 'Не удалось открыть ссылку.');
    } finally { setBusy(false); }
  };

  return (
    <section className="glass rise rounded-[26px] p-4">
      <div className="mb-3 flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#ff5500]/15 text-[#ff6a22]"><LuLink2 size={19} /></span>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold">Открыть ссылку SoundCloud</h3>
          <p className="text-[12.5px] leading-snug text-muted">Без API-ключа · публичные треки, плейлисты и профили</p>
        </div>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="url" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          value={value} onChange={e => setValue(e.target.value)}
          placeholder="https://soundcloud.com/artist/track"
          aria-label="Ссылка SoundCloud" required
          className="h-11 min-w-0 flex-1 rounded-full border border-[var(--line)] bg-[var(--chip)] px-4 text-[13.5px] outline-none transition focus:border-accent"
        />
        <Button type="submit" variant="solid" size="md" disabled={busy || !value.trim()} className="sm:min-w-[124px]">
          {busy ? <><LuLoaderCircle className="animate-spin" size={16} />Открываем</> : <><LuExternalLink size={16} />Открыть</>}
        </Button>
      </form>
      {error && <p className="mt-2 px-1 text-[12.5px] text-danger" role="alert">{error}</p>}
      {!compact && <p className="mt-2 px-1 text-[11.5px] leading-snug text-faint">Звук воспроизводится через официальный встроенный плеер SoundCloud. Прямой поток и поиск по всему каталогу требуют одобренного API-доступа.</p>}
    </section>
  );
}
