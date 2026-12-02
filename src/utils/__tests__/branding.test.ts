import { describe, expect, it } from 'vitest';
import {
  CONFIGMAP_NS,
  LOGO_CONFIGMAP_NAME,
  isOwnLogoName,
  logoConfigMap,
  isPatchTestFailure,
  resetBrandingPatches,
} from '../branding';
import { OCT_EXTENSION_LABEL, hasToolLabel } from '../k8s-resources';

describe('logoConfigMap', () => {
  it('labels a new logo ConfigMap as this tool\'s', () => {
    const cm = logoConfigMap('logo.png', 'AAAA');
    expect(cm.metadata).toEqual({
      name: LOGO_CONFIGMAP_NAME,
      namespace: CONFIGMAP_NS,
      labels: { [OCT_EXTENSION_LABEL]: 'oct-banner' },
    });
    expect(cm.binaryData).toEqual({ 'logo.png': 'AAAA' });
    expect(hasToolLabel(cm)).toBe(true);
  });

  it('keeps the labels and resourceVersion of an existing ConfigMap and adds the label', () => {
    const cm = logoConfigMap('logo.svg', 'BBBB', {
      metadata: { name: LOGO_CONFIGMAP_NAME, resourceVersion: '42', labels: { team: 'ops' } },
      binaryData: { 'logo.png': 'old' },
    });
    expect(cm.metadata?.resourceVersion).toBe('42');
    expect(cm.metadata?.labels).toEqual({ team: 'ops', [OCT_EXTENSION_LABEL]: 'oct-banner' });
    expect(cm.binaryData).toEqual({ 'logo.svg': 'BBBB' });
  });
});

describe('isOwnLogoName', () => {
  it('owns the logo ConfigMap by name, labelled or not', () => {
    // An older version created custom-console-logo without the label; it is still the tool's.
    const olderUnlabelled = { metadata: { name: LOGO_CONFIGMAP_NAME, namespace: CONFIGMAP_NS } };
    expect(hasToolLabel(olderUnlabelled)).toBe(false);
    expect(isOwnLogoName(olderUnlabelled.metadata.name)).toBe(true);
  });

  it('does not own other ConfigMaps', () => {
    expect(isOwnLogoName('console-custom-logo')).toBe(false);
    expect(isOwnLogoName(undefined)).toBe(false);
    expect(isOwnLogoName('')).toBe(false);
  });
});

describe('resetBrandingPatches', () => {
  it('removes only the logo and product name', () => {
    expect(
      resetBrandingPatches({
        customLogoFile: { name: LOGO_CONFIGMAP_NAME, key: 'logo.png' },
        customProductName: 'Mine',
      }),
    ).toEqual([
      { op: 'test', path: '/spec/customization/customLogoFile/name', value: LOGO_CONFIGMAP_NAME },
      { op: 'remove', path: '/spec/customization/customLogoFile' },
      { op: 'remove', path: '/spec/customization/customProductName' },
    ]);
  });

  it('tests the logo reference on the server before removing it', () => {
    const [first, second] = resetBrandingPatches({ customLogoFile: { name: LOGO_CONFIGMAP_NAME, key: 'logo.png' } });
    expect(first).toEqual({ op: 'test', path: '/spec/customization/customLogoFile/name', value: LOGO_CONFIGMAP_NAME });
    expect(second.op).toBe('remove');
  });

  it('recognises a failed test op', () => {
    expect(isPatchTestFailure({ json: { code: 422, message: 'testing value /spec/customization/customLogoFile/name failed: test failed' } })).toBe(true);
    expect(isPatchTestFailure({ message: 'test failed' })).toBe(true);
    expect(isPatchTestFailure({ json: { code: 403, message: 'forbidden' } })).toBe(false);
  });

  it('leaves a logo that points at someone else\'s ConfigMap', () => {
    expect(
      resetBrandingPatches({
        customLogoFile: { name: 'console-custom-logo', key: 'logo.png' },
        customProductName: 'Mine',
      }),
    ).toEqual([{ op: 'remove', path: '/spec/customization/customProductName' }]);
    expect(resetBrandingPatches({ customLogoFile: { name: 'console-custom-logo', key: 'a.svg' } })).toEqual([]);
  });

  it('does nothing when neither field is set', () => {
    expect(resetBrandingPatches(undefined)).toEqual([]);
    expect(resetBrandingPatches({})).toEqual([]);
  });
});
