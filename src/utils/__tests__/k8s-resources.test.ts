import { describe, expect, it } from 'vitest';
import {
  ConsoleNotificationKind,
  OCT_EXTENSION_LABEL,
  getK8sErrorCode,
  getK8sErrorMessage,
  hasToolLabel,
  isForbiddenError,
  isOwnNotification,
  withToolLabel,
} from '../k8s-resources';

const notification = (name: string, labels?: Record<string, string>): ConsoleNotificationKind => ({
  apiVersion: 'console.openshift.io/v1',
  kind: 'ConsoleNotification',
  metadata: { name, labels },
  spec: { text: 'hello', location: 'BannerTop' },
});

describe('notification ownership', () => {
  it('owns notifications carrying the extension label, whatever their name', () => {
    expect(isOwnNotification(notification('custom-name', { [OCT_EXTENSION_LABEL]: 'oct-banner' }))).toBe(true);
  });

  it('owns the unlabelled oct-banner notification made by older versions', () => {
    expect(isOwnNotification(notification('oct-banner'))).toBe(true);
  });

  it('does not own other notifications', () => {
    expect(isOwnNotification(notification('cluster-maintenance'))).toBe(false);
    expect(isOwnNotification(notification('other', { [OCT_EXTENSION_LABEL]: 'oct-other-tool' }))).toBe(false);
  });
});

describe('labels', () => {
  it('adds the extension label and keeps existing labels', () => {
    expect(withToolLabel({ team: 'ops' })).toEqual({ team: 'ops', [OCT_EXTENSION_LABEL]: 'oct-banner' });
    expect(withToolLabel()).toEqual({ [OCT_EXTENSION_LABEL]: 'oct-banner' });
  });

  it('detects the label', () => {
    expect(hasToolLabel({ metadata: { labels: withToolLabel() } })).toBe(true);
    expect(hasToolLabel({ metadata: { name: 'x' } })).toBe(false);
    expect(hasToolLabel(null)).toBe(false);
  });
});

describe('k8s errors', () => {
  // OpenShift 5.0's useK8sWatchResource reports "no error" as undefined; the page reads it during render.
  it('treats a missing error as no error', () => {
    for (const err of [undefined, null, '', 0, false]) {
      expect(getK8sErrorCode(err)).toBeUndefined();
      expect(getK8sErrorMessage(err)).toBe('');
      expect(isForbiddenError(err)).toBe(false);
    }
  });
  it('reads the code and message of API errors', () => {
    const err = { json: { code: 403, message: 'consolenotifications is forbidden' }, message: 'Forbidden' };
    expect(getK8sErrorCode(err)).toBe(403);
    expect(getK8sErrorMessage(err)).toBe('consolenotifications is forbidden');
    expect(isForbiddenError(err)).toBe(true);
    expect(getK8sErrorCode({ status: 404 })).toBe(404);
    expect(getK8sErrorCode('forbidden')).toBeUndefined();
  });
});
