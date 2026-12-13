export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION || '1.0.0';

export const GITHUB_REPO = 'xavieinarachixqui18/Nubelle';

export const PERMANENT_APK_URL = `https://github.com/${GITHUB_REPO}/releases/latest/download/Pixel-Heart.apk`;

export interface UpdateCheckResult {
  hasUpdate: boolean;
  latestVersion: string;
  downloadUrl: string;
}

export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export async function checkForAppUpdate(): Promise<UpdateCheckResult | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`,
      {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { tag_name?: string };
    const latestVersion = (data.tag_name ?? '').replace(/^v/i, '').trim();
    if (!latestVersion) return null;

    return {
      hasUpdate: compareVersions(latestVersion, APP_VERSION) > 0,
      latestVersion,
      downloadUrl: PERMANENT_APK_URL,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
