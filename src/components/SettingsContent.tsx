import { LuCheck, LuMoon, LuMonitor, LuSparkles, LuSun, LuVibrate, LuZap, LuMicVocal, LuSearch } from 'react-icons/lu';
import { cfgStore } from '@/lib/appConfig';
import { cn } from '@/lib/cn';
import { effectiveQuality, QUALITY_META, updateSettings, useSettings } from '@/lib/settings';
import type { Quality } from '@/lib/types';
import { Group, Segmented, SettingRow, Switch } from './ui/controls';

const Q_ORDER: Quality[] = ['auto', 'high', 'medium', 'low'];

export function SettingsContent() {
  const s = useSettings(x => x);
  const cfg = cfgStore.use(x => x.cfg);
  const eff = effectiveQuality(s.quality);
  const effLabel = { high: 'Высокое', medium: 'Среднее', low: 'Экономия' }[eff];

  return (
    <div>
      <Group
        title="Качество"
        hint={s.quality === 'auto' ? `Сейчас по сети выбрано: «${effLabel}». Влияет на размер обложек, предзагрузку и эффекты.` : 'SoundCloud выбирает доступный поток; профиль влияет на обложки, предзагрузку и визуальные эффекты.'}
      >
        {Q_ORDER.map(q => (
          <button
            key={q} type="button" role="radio" aria-checked={s.quality === q}
            onClick={() => updateSettings({ quality: q })}
            className="press flex w-full items-center gap-3 py-3 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-semibold">{QUALITY_META[q].label}</span>
              <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{QUALITY_META[q].desc}</span>
            </span>
            <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border transition-colors', s.quality === q ? 'border-accent bg-accent text-on-accent' : 'border-[var(--line)] text-transparent')}>
              <LuCheck size={14} strokeWidth={3} />
            </span>
          </button>
        ))}
      </Group>

      <Group title="Оформление">
        <div className="py-3">
          <Segmented
            label="Тема" value={s.theme} onChange={theme => updateSettings({ theme })}
            options={[
              { id: 'auto', label: <><LuMonitor size={15} />Авто</> },
              { id: 'dark', label: <><LuMoon size={15} />Тёмная</> },
              { id: 'light', label: <><LuSun size={15} />Светлая</> },
            ]}
          />
        </div>
        <div className="py-3">
          <SettingRow icon={<LuSparkles size={18} />} title="Эффекты Liquid Glass" desc="Размытие и анимированный фон. «Лёгкие» экономят батарею на слабых телефонах." />
          <Segmented label="Эффекты" className="mt-1" value={s.lite} onChange={lite => updateSettings({ lite })} options={[{ id: 'auto', label: 'Авто' }, { id: 'off', label: 'Все эффекты' }, { id: 'on', label: 'Лёгкие' }]} />
        </div>
        <SettingRow icon={<LuVibrate size={18} />} title="Тактильный отклик" desc="Лёгкая вибрация при нажатиях" right={<Switch label="Тактильный отклик" checked={s.haptics} onChange={haptics => updateSettings({ haptics })} />} />
        <SettingRow icon={<LuMicVocal size={18} />} title="Тексты песен" desc="Открывать текст сразу вместе с плеером" right={<Switch label="Тексты сразу" checked={s.autoLyrics} onChange={autoLyrics => updateSettings({ autoLyrics })} />} />
      </Group>

      <Group title="Музыкальный источник" hint="NEO использует только SoundCloud. Без API можно открывать публичные ссылки официальным встроенным плеером; глобальный поиск и прямые потоки требуют одобренного API-доступа.">
        <SettingRow icon={<span className="grid size-8 place-items-center rounded-xl bg-[#ff5500]/15 text-[#ff6a22]">☁</span>} title="SoundCloud" desc={cfg?.mode === 'api' || cfg?.sources?.some(x => x.id === 'soundcloud' && x.enabled) ? 'API подключён · поиск и прямой поток доступны' : 'Режим ссылок · API-ключи не настроены'} />
      </Group>

      <p className="px-2 pb-2 text-center text-[12px] text-faint"><LuZap className="mr-1 inline -translate-y-px" size={12} /><LuSearch className="mr-1 inline -translate-y-px" size={12} />neo-music {cfg?.version ? `v${cfg.version}` : ''}</p>
    </div>
  );
}
