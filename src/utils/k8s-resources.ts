import type { K8sModel } from '@openshift-console/dynamic-plugin-sdk';

/** Cluster-scoped OpenShift Console banner / notification. */
export const ConsoleNotificationModel: K8sModel = {
  apiVersion: 'v1',
  apiGroup: 'console.openshift.io',
  kind: 'ConsoleNotification',
  abbr: 'CN',
  label: 'ConsoleNotification',
  labelPlural: 'ConsoleNotifications',
  plural: 'consolenotifications',
  namespaced: false,
};

export type ConsoleNotificationLocation = 'BannerTop' | 'BannerBottom' | 'BannerTopBottom';

export type ConsoleNotificationKind = {
  apiVersion: string;
  kind: string;
  metadata: {
    name: string;
    uid?: string;
    resourceVersion?: string;
    labels?: Record<string, string>;
  };
  spec: {
    text: string;
    location?: ConsoleNotificationLocation;
    color?: string;
    backgroundColor?: string;
    link?: {
      href: string;
      text: string;
    };
  };
};

/** Product identity for a banner we create — not a lab name. */
export const OCT_BANNER_NAME = 'oct-banner';

/** Label on every object this tool creates (OCT extension standard). */
export const OCT_EXTENSION_LABEL = 'communitytools.io/extension';
export const OCT_EXTENSION_ID = 'oct-banner';

type Labelled = { metadata?: { name?: string; labels?: Record<string, string> } };

/** True when the object carries this tool's extension label. */
export function hasToolLabel(obj: Labelled | null | undefined): boolean {
  return obj?.metadata?.labels?.[OCT_EXTENSION_LABEL] === OCT_EXTENSION_ID;
}

/** Labels with this tool's extension label added (existing labels kept). */
export function withToolLabel(labels?: Record<string, string>): Record<string, string> {
  return { ...labels, [OCT_EXTENSION_LABEL]: OCT_EXTENSION_ID };
}

/**
 * A notification this tool may edit or remove: it carries the label, or it is
 * named `oct-banner`. Versions before the label only ever created that name,
 * so the name rule keeps their banners manageable; editing one adds the label.
 */
export function isOwnNotification(n: ConsoleNotificationKind): boolean {
  return hasToolLabel(n) || n.metadata?.name === OCT_BANNER_NAME;
}

export const DEFAULT_BANNER_BG = '#0088ce';
export const DEFAULT_BANNER_FG = '#ffffff';

export function getK8sErrorMessage(err: unknown): string {
  if (!err) return '';
  if (typeof err === 'string') return err;
  const obj = err as {
    message?: string;
    json?: { message?: string };
  };
  return obj.json?.message || obj.message || String(err);
}

export function getK8sErrorCode(err: unknown): number | undefined {
  // useK8sWatchResource reports "no error" as undefined on newer consoles (OpenShift 5.0), so callers
  // may pass undefined or null here during render.
  if (!err || typeof err !== 'object') return undefined;
  const obj = err as { json?: { code?: number }; status?: number; code?: number };
  return obj.json?.code ?? obj.status ?? obj.code;
}

export function isForbiddenError(err: unknown): boolean {
  const code = getK8sErrorCode(err);
  if (code === 403) return true;
  const msg = getK8sErrorMessage(err).toLowerCase();
  return msg.includes('forbidden') || msg.includes('cannot list resource');
}
