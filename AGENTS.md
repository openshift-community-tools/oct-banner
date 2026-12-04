# AGENTS.md — Banner (OCT extension)

This is **OpenShift Community Tools (OCT)**, a **community project**, not an official Red Hat supported product. Do not describe it as official Red Hat software.

This repository is the **Banner** ConsolePlugin: show and customize the OpenShift Console banner, logo, and branding. Change text, colors, and console appearance. It is **not** the OCT storefront. Catalog hubs live in `oct-storefront`.

## How this module fits OCT

This repository is an OCT extension. Build and release it as the guide says: **[Building an OCT extension](https://github.com/openshift-community-tools/oct-storefront/blob/main/docs/extension-standard.md)** (oct-storefront `docs/extension-standard.md`). When this file and the guide disagree, the guide wins; fix this file. The exception: released identifiers (routes, proxy aliases, ports, Service and ServiceAccount names) stay as they are, even where they differ from the guide's conventions.

- **Shape:** plugin-only. The page does its work in the browser with the signed-in user's own permissions (console SDK); no backend, no companions.
- **Catalog entry:** oct-storefront `catalog/tools/oct-banner.yaml`. After editing it, run `python3 scripts/gen-catalog.py` there; `catalog/community.yaml` is generated from the tool files and never edited by hand.
- **Current release model:** plugin-only rows (no manifest of their own). The storefront installs them from its bundled plugin manifest, `catalog/deploy/oct-banner.yaml` (`deploy/install.yaml` here is the same file), and sets the row's image on the plugin Deployment. A release is the two image tags, the `v<x.y.z>` tag and a catalog pull request with two rows ([guide, 3.7](https://github.com/openshift-community-tools/oct-storefront/blob/main/docs/extension-standard.md#37-release-images-bundle-tag-catalog-pull-request)); in that pull request also bump the plugin image in `catalog/deploy/oct-banner.yaml`, which `scripts/validate-catalog.sh` checks against the newest row. No storefront release is needed. A change to the manifests themselves (not only the image) changes that file, and reaches clusters only with a storefront release.

## Identifiers

| | Value |
| --- | --- |
| Plugin ID / ConsolePlugin / `package.json` `consolePlugin.name` | **`oct-banner`** |
| Image | `quay.io/<org>/oct-banner:1.2.0-ocp4.22` (`<semver>-ocp<major.minor>`) |
| i18n | `plugin__oct-banner` |
| Route | `/community-tools/management/banner` |

Display name is **Banner**. No PVC or discovery sidecar.

**Current version:** `1.2.0` (package.json / consolePlugin.version).

## What this plugin owns

- Read cluster-scoped `ConsoleNotification` objects (`console.openshift.io/v1`)
- Edit and remove only its own notifications: those labelled `communitytools.io/extension: oct-banner`, plus the unlabelled `oct-banner` that versions before the label created (editing it adds the label). Other notifications are shown read-only.
- Apply new text / background / text color; create a labelled `oct-banner` when the tool has no banner yet
- **Console Branding** (v1.1.0) — upload a custom logo to the `custom-console-logo` ConfigMap in `openshift-config` (labelled `communitytools.io/extension: oct-banner` on create or update) and set the product name; both are referenced from `spec.customization` (`customLogoFile`, `customProductName`) of `consoles.operator.openshift.io/cluster`. The tool owns `custom-console-logo` **by name**, labelled or not (older versions created it unlabelled): upload overwrites it and **Reset** deletes it. Reset removes only those two fields, and `customLogoFile` only when it points at `custom-console-logo`; a logo from any other ConfigMap is someone else's and is left in place. The reset JSON patch starts with a `test` op on `customLogoFile/name`, so a logo reference changed after the page loaded makes the whole patch fail (422, `isPatchTestFailure`): nothing is reset, the page says so and reloads.

Uses the signed-in user's console credentials (Console SDK). No extra ServiceAccount.

Upgrade notes for 1.2.0 are in the README (**Upgrade notes**).

## OpenShift and extension versions

Two axes in the catalog: git tag **`v1.x.x`** (semver) and optional branch **`ocp-X.Y`** when PatternFly or APIs diverge. Image tags **always** `<semver>-ocp<major.minor>` (e.g. `1.1.0-ocp4.22`). **Always publish both** `<semver>-ocp4.21` and `<semver>-ocp4.22` (same digest if bits match). Catalog `versions[]` lists both minors when those tags exist.

- Git: `main` tracks the newest supported minor (currently **4.22**).
- PatternFly 6 on 4.22; do not mix PF majors on one branch.

## Navigation

This plugin **does not** register the Community Tools section or hubs. Open from the storefront **Management** tile or `/community-tools/management/banner`.

## No environment-specific hardcoding

Never bake in lab banner text, colors, hostnames, StorageClasses, or similar. Load `ConsoleNotification` from the cluster. Optional create name is `oct-banner` (product identity). Default colors `#0088ce` / `#ffffff` are OpenShift Console examples, not a lab name. See `.cursor/rules/oct-no-env-hardcoding.mdc`.

## Catalog tile

The catalog entry lives only in the storefront: [`catalog/tools/oct-banner.yaml`](https://github.com/openshift-community-tools/oct-storefront/blob/main/catalog/tools/oct-banner.yaml) (`metadata.name: oct-banner`; run `scripts/gen-catalog.py` after editing it), with the bundled plugin manifest in `catalog/deploy/oct-banner.yaml`. Keep `deploy/install.yaml` here identical to that bundle. Objects the page creates or patches are declared in the entry's `spec.security`; update it when that changes. **Do not list `versions[]` until the combined public image tag exists.**

## Add must go Ready

Follow **oct-storefront** `docs/extension-standard.md`. Confirm the plugin Deployment is Running. This plugin has no PVC.

## PatternFly 6

Import from `@patternfly/react-core` ^6. Do **not** import PatternFly CSS. Prefix new CSS `bn-`. Include `CommunityDisclaimer`.

## Verify

```bash
yarn install
yarn verify   # ts-check, check-i18n, check-repo, unit tests (vitest), build (same as CI)
```

`yarn check-i18n --fix` adds missing translation keys. Contributor workflow and the maintainer-only release steps: [CONTRIBUTING.md](CONTRIBUTING.md).

Do not `oc apply` or push images unless asked.
