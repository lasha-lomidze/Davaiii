import { Platform, Share } from 'react-native';

/** Public link for an invite code. Placeholder domain until deep links are set up. */
export const inviteLink = (code: string) => `https://davaiii.app/c/${code}`;

/** Copies text where the platform allows it (web clipboard). Returns false if it couldn't. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web' && globalThis.navigator?.clipboard) {
      await globalThis.navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or insecure context.
  }
  // Native: needs expo-clipboard once added. Stub for now.
  console.log('[challenges] copy (stub):', text);
  return false;
}

/** System share sheet; falls back to copying on browsers without Web Share. */
export async function shareText(message: string, url?: string): Promise<'shared' | 'copied' | 'stub'> {
  try {
    if (Platform.OS !== 'web' || (globalThis.navigator && 'share' in globalThis.navigator)) {
      await Share.share(Platform.OS === 'ios' && url ? { message, url } : { message: url ? `${message}\n${url}` : message });
      return 'shared';
    }
  } catch {
    // Dismissed or unsupported: fall through.
  }
  return (await copyText(url ? `${message} ${url}` : message)) ? 'copied' : 'stub';
}
