import { webConfig } from '@/app/components/utils/webConfig';

const OPEN_APP_TIMEOUT_MS = 2000;

export function claimAppDeepLink(token: string): string {
  return `${webConfig.appScheme}://claim/${encodeURIComponent(token)}`;
}

export function tryOpenClaimApp(token: string, onAppMissing: () => void): void {
  let didLeave = false;
  const markLeft = () => {
    didLeave = true;
  };

  const onVisibility = () => {
    if (document.hidden) markLeft();
  };

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', markLeft);
  window.addEventListener('blur', markLeft);

  window.location.href = claimAppDeepLink(token);

  window.setTimeout(() => {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', markLeft);
    window.removeEventListener('blur', markLeft);
    if (!didLeave && !document.hidden) onAppMissing();
  }, OPEN_APP_TIMEOUT_MS);
}