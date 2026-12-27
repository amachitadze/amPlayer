import { useEffect, useState } from 'react';
import { getNativeStatus, openAppSettings, requestBattery, requestNotifications, sendTestNotification, type NativeStatus } from '../lib/nativeBridge';
import { useT } from '../locales';

const MAKERS: Record<string, 'xiaomi' | 'huawei' | 'samsung' | 'oppo'> = {
  xiaomi: 'xiaomi', redmi: 'xiaomi', poco: 'xiaomi',
  huawei: 'huawei', honor: 'huawei',
  samsung: 'samsung',
  oppo: 'oppo', realme: 'oppo', oneplus: 'oppo',
};

const btn = 'shrink-0 h-9 px-3 rounded-xl bg-[var(--text-main)] text-[var(--surface)] text-xs font-bold';

/** ნებართვების მდგომარეობა (მხოლოდ APK-ში) */
export function DeviceStatus() {
  const tr = useT();
  const [status, setStatus] = useState<NativeStatus | null>(getNativeStatus);
  const [test, setTest] = useState<'idle' | 'asking' | 'ok' | 'failed'>('idle');

  useEffect(() => {
    const run = () => setStatus(getNativeStatus());
    window.addEventListener('avma:resume', run);
    return () => window.removeEventListener('avma:resume', run);
  }, []);

  if (!status) return null;
  const maker = MAKERS[status.manufacturer];

  const row = (label: string, ok: boolean, fix: () => void) => (
    <div className="flex items-center gap-3 min-h-14 px-3.5 py-2">
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-[var(--text-main)]">{label}</span>
        <span className={`block text-[11px] ${ok ? 'text-emerald-600' : 'text-orange-600'}`}>{ok ? '✓' : tr.device.needsAction}</span>
      </span>
      <button onClick={fix} className={ok ? 'shrink-0 h-9 px-3 rounded-xl bg-[var(--bg-main)] text-[var(--text-main)] text-xs font-bold' : btn}>{tr.device.open}</button>
    </div>
  );

  return (
    <section className="rounded-xl border border-[var(--border-color)] divide-y divide-[var(--border-color)]">
      {row(tr.device.notifications, status.notifications, requestNotifications)}
      {row(tr.device.battery, status.battery, requestBattery)}
      {maker && (
        <div className="flex items-center gap-3 px-3.5 py-2.5">
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold text-[var(--text-main)]">{tr.device.autostart}</span>
            <span className="block text-[11px] text-[var(--text-muted)]">{tr.device.checkManually} — {tr.device[maker]}</span>
          </span>
          <button onClick={openAppSettings} className={btn}>{tr.device.open}</button>
        </div>
      )}
      <div className="px-3.5 py-2.5 flex flex-wrap items-center gap-2">
        {test === 'asking' ? (
          <>
            <span className="flex-1 text-sm font-semibold text-[var(--text-main)]">{tr.device.received}</span>
            <button onClick={() => setTest('ok')} className={btn}>{tr.device.yes}</button>
            <button onClick={() => setTest('failed')} className={btn}>{tr.device.no}</button>
          </>
        ) : (
          <>
            <span className="flex-1 min-w-0 text-[11px] text-[var(--text-muted)]">
              {test === 'ok' ? '✓ ' + tr.device.testOk : test === 'failed' ? tr.device.testFailed : tr.device.testHint}
            </span>
            <button onClick={() => (sendTestNotification() ? setTest('asking') : requestNotifications())} className={btn}>{tr.device.test}</button>
          </>
        )}
      </div>
    </section>
  );
}
