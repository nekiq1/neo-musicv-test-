import { LuDownload } from 'react-icons/lu';
import { SettingsContent } from '@/components/SettingsContent';
import { ScreenHeader } from '@/components/Section';
import { Group, SettingRow } from '@/components/ui/controls';
import { useLib } from '@/lib/library';
import { isTelegram, tgPlatform, tgUser } from '@/lib/tg';
import { usePwaInstall } from '@/lib/pwa';
import { ui } from '@/lib/ui';

export function Profile() {
  const favs = useLib(s => s.favs.length), lists = useLib(s => s.playlists.length), saved = useLib(s => s.imported.length);
  const u = tgUser();
  const pwa = usePwaInstall();
  const name = u?.first_name || (isTelegram() ? 'Слушатель' : 'Гость');

  return (
    <div className="scroll h-full pb-[calc(var(--dock)+var(--mini-h)+28px)] md:pb-[calc(var(--mini-h)+40px)]">
      <ScreenHeader title="Профиль" />
      <div className="px-5">
        <div className="glass rise mb-5 flex items-center gap-4 rounded-[30px] p-4">
          {u?.photo_url
            ? <img src={u.photo_url} alt="" className="size-16 rounded-full object-cover" referrerPolicy="no-referrer" />
            : <span className="grid size-16 place-items-center rounded-full bg-accent text-2xl font-extrabold text-on-accent">{name[0]?.toUpperCase()}</span>}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xl font-bold">{name}</p>
            <p className="truncate text-[13.5px] text-muted">
              {isTelegram() ? `Telegram · ${tgPlatform()} · коллекция на устройстве` : 'Данные хранятся на этом устройстве'}
            </p>
            <p className="mt-1 text-[13px] font-semibold text-accent">{favs} любимых · {lists} плейлистов · {saved} ссылок</p>
          </div>
        </div>

        {pwa.canInstall && <Group title="Приложение">
          <SettingRow icon={<LuDownload size={18} />} title="Установить на экран «Домой»" desc="Открывается как отдельное приложение" onClick={pwa.install} />
        </Group>}

        <SettingsContent />

        <div className="mb-6 flex justify-center gap-3 text-[13px] text-faint">
          <button type="button" className="underline-offset-2 hover:underline" onClick={() => ui.set({ terms: true })}>Условия использования</button>
        </div>
      </div>
    </div>
  );
}
