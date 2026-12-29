import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { KeepAwake } from '@capacitor-community/keep-awake';

export function isNativeMobile(): boolean {
  return Capacitor.isNativePlatform();
}

export async function initWooplioMobileShell(): Promise<void> {
  if (!isNativeMobile()) return;

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#110F0E' });
  } catch {
    // Ignore on platforms where StatusBar API is restricted
  }

  try {
    await KeepAwake.keepAwake();
  } catch {
    // Optional wake-lock
  }

  // Handle Universal Links (wooplio.app/play?room=...) & custom wooplio:// scheme
  App.addListener('appUrlOpen', ({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.pathname.startsWith('/play') || parsed.pathname.startsWith('/host')) {
        window.location.href = `https://wooplio.app${parsed.pathname}${parsed.search}`;
      }
    } catch {
      // Ignore malformed deep link
    }
  });
}

export async function nativeBuzzerHaptic(heavy = true): Promise<void> {
  if (!isNativeMobile()) return;
  try {
    await Haptics.impact({ style: heavy ? ImpactStyle.Heavy : ImpactStyle.Medium });
  } catch {
    // Ignore unsupported devices
  }
}
