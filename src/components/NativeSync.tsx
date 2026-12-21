import { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { nativeSetState, registerNativeHandler } from '../lib/nativeBridge';

/**
 * APK-ის ვიჯეტებთან კავშირი: აცნობებს რეჟიმს და ძილის ტაიმერს,
 * ვიჯეტის ღილაკებზე (მთვარე, მანქანა) კი შესაბამის მოქმედებას ასრულებს.
 * ჩვეულებრივ ბრაუზერში არაფერს აკეთებს.
 */
export function NativeSync() {
  const appMode = useStore((s) => s.appMode);
  const sleepOn = useStore((s) => !!s.sleepTimerEndTime);
  const setSleepTimer = useStore((s) => s.setSleepTimer);
  const setCarModeOpen = useStore((s) => s.setCarModeOpen);

  useEffect(() => { nativeSetState(appMode, sleepOn); }, [appMode, sleepOn]);

  useEffect(() => {
    registerNativeHandler('sleep', () => setSleepTimer(useStore.getState().sleepTimerEndTime ? null : 30));
    registerNativeHandler('car', () => setCarModeOpen(true));
    return () => { registerNativeHandler('sleep', null); registerNativeHandler('car', null); };
  }, [setSleepTimer, setCarModeOpen]);

  return null;
}
