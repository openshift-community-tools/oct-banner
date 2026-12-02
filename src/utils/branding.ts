import { getK8sErrorCode, getK8sErrorMessage, withToolLabel } from './k8s-resources';

/** Where the Console operator reads a custom logo from. */
export const CONFIGMAP_NS = 'openshift-config';
export const LOGO_CONFIGMAP_NAME = 'custom-console-logo';

interface K8sMetadata {
  name?: string;
  namespace?: string;
  resourceVersion?: string;
  uid?: string;
  labels?: Record<string, string>;
}

export interface BrandingCustomization {
  customLogoFile?: { name: string; key: string };
  customProductName?: string;
}

export interface ConsoleOperatorConfig {
  apiVersion?: string;
  kind?: string;
  metadata?: K8sMetadata;
  spec?: {
    customization?: BrandingCustomization;
  };
}

export interface ConfigMapResource {
  apiVersion?: string;
  kind?: string;
  metadata?: K8sMetadata;
  data?: Record<string, string>;
  binaryData?: Record<string, string>;
}

export type Patch = { op: string; path: string; value?: unknown };

/**
 * The tool owns its logo ConfigMap by name: `custom-console-logo` in
 * `openshift-config` is always this tool's, labelled or not (versions before
 * the label created it unlabelled). Upload overwrites it and Reset deletes it.
 * A logo reference to any other ConfigMap belongs to someone else.
 */
export function isOwnLogoName(name?: string | null): boolean {
  return name === LOGO_CONFIGMAP_NAME;
}

/**
 * The logo ConfigMap to write, labelled as this tool's. When it already exists,
 * its labels and resourceVersion are kept so the PUT updates it in place.
 */
export function logoConfigMap(
  key: string,
  base64: string,
  existing?: ConfigMapResource | null,
): ConfigMapResource {
  const resourceVersion = existing?.metadata?.resourceVersion;
  return {
    apiVersion: 'v1',
    kind: 'ConfigMap',
    metadata: {
      name: LOGO_CONFIGMAP_NAME,
      namespace: CONFIGMAP_NS,
      labels: withToolLabel(existing?.metadata?.labels),
      ...(resourceVersion ? { resourceVersion } : {}),
    },
    binaryData: { [key]: base64 },
  };
}

/**
 * JSON patch that reverts only the two customization fields this tool sets
 * (logo and product name). The logo reference is removed only when it points
 * at this tool's ConfigMap, and a `test` op first checks it still does on the
 * server, so a logo someone set after the page loaded is never removed (the
 * whole patch fails instead; see isPatchTestFailure). Other
 * `spec.customization` fields are left alone.
 */
export function resetBrandingPatches(customization?: BrandingCustomization): Patch[] {
  const patches: Patch[] = [];
  if (customization?.customLogoFile && isOwnLogoName(customization.customLogoFile.name)) {
    patches.push(
      { op: 'test', path: '/spec/customization/customLogoFile/name', value: LOGO_CONFIGMAP_NAME },
      { op: 'remove', path: '/spec/customization/customLogoFile' },
    );
  }
  if (customization?.customProductName) {
    patches.push({ op: 'remove', path: '/spec/customization/customProductName' });
  }
  return patches;
}

/** The API server rejected a JSON patch because a `test` op did not match (HTTP 422). */
export function isPatchTestFailure(err: unknown): boolean {
  return getK8sErrorCode(err) === 422 || /test(ing value .*)? failed/i.test(getK8sErrorMessage(err));
}
