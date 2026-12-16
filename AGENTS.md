# AGENTS.md — Banner (OCT extension)

This is **OpenShift Community Tools (OCT)**, a **community project**, not an official Red Hat supported product. Do not describe it as official Red Hat software.

This repository is the **Banner** ConsolePlugin: show and customize the OpenShift Console banner, logo, and branding. Change text, colors, and console appearance. It is **not** the OCT storefront. Catalog hubs live in `oct-storefront`.

## How this module fits OCT

This repository is an OCT extension. Build and release it as the guide says: **[Building an OCT extension](https://github.com/openshift-community-tools/oct-storefront/blob/main/docs/extension-standard.md)** (oct-storefront `docs/extension-standard.md`). When this file and the guide disagree, the guide wins; fix this file. The exception: released identifiers (routes, proxy aliases, ports, Service and ServiceAccount names) stay as they are, even where they differ from the guide's conventions.

- **Shape:** plugin-only. The page does its work in the browser with the signed-in user's own permissions (console SDK); no backend, no companions.
- **Catalog entry:** oct-storefront `catalog/tools/oct-banner.yaml`. After editing it, run `python3 scripts/gen-catalog.py` there; `catalog/community.yaml` is generated from the tool files and never edited by hand.
- **Current release model: module-owned bundle, since 1.2.1.** Each release publishes a digest-pinned `deploy/bundle.yaml`, rendered from `deploy/install.yaml`, at its `v<x.y.z>` tag, and the catalog rows pin it by `deployURL` and `deploySHA256`. A release needs a catalog pull request but no storefront release ("Releasing" below). The storefront's `catalog/deploy/oct-banner.yaml` is frozen at 1.2.0, which the older rows still install from: never regenerate it or bump its image.

## Identifiers

| | Value |
| --- | --- |
| Plugin ID / ConsolePlugin / `package.json` `consolePlugin.name` | **`oct-banner`** |
| Image | `quay.io/<org>/oct-banner:1.2.2-ocp4.22` (`<semver>-ocp<major.minor>`) |
| i18n | `plugin__oct-banner` |
| Route | `/community-tools/management/banner` |

Display name is **Banner**. No PVC or discovery sidecar.

**Current version:** `1.2.2` (package.json / consolePlugin.version).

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

Never bake in lab banner text, colors, hostnames, StorageClasses, or similar. Load `ConsoleNotification` from the cluster. Optional create name is `oct-banner` (product identity). Default colors `#0088ce` / `#ffffff` are OpenShift Console examples, not a lab name. See the guide's rule ([8.6](https://github.com/openshift-community-tools/oct-storefront/blob/main/docs/extension-standard.md#86-no-environment-hardcoding)).

## Catalog tile

The catalog entry lives only in the storefront: [`catalog/tools/oct-banner.yaml`](https://github.com/openshift-community-tools/oct-storefront/blob/main/catalog/tools/oct-banner.yaml) (`metadata.name: oct-banner`; run `scripts/gen-catalog.py` after editing it), with the rows pointing at this repository's release bundle ("Releasing"). The storefront's `catalog/deploy/oct-banner.yaml` is frozen at 1.2.0. Objects the page creates or patches are declared in the entry's `spec.security`; update it when that changes. **Do not list `versions[]` until the combined public image tag exists.**

## Add must go Ready

Follow **oct-storefront** `docs/extension-standard.md`. Confirm the plugin Deployment is Running. This plugin has no PVC.

## PatternFly 6

Import from `@patternfly/react-core` ^6. Do **not** import PatternFly CSS. Prefix new CSS `bn-`. Include `CommunityDisclaimer`.

## Releasing

From 1.2.1 on, Banner is a **module-owned release**: this repository publishes its own install bundle, `deploy/bundle.yaml`, at its `v<version>` tag, and the storefront catalog rows point at that commit. **A release needs no storefront release:** no storefront version bump, image or tag, only a catalog pull request with the new rows. The steps follow the guide, [3.7](https://github.com/openshift-community-tools/oct-storefront/blob/main/docs/extension-standard.md#37-release-images-bundle-tag-catalog-pull-request); the storefront side is in its AGENTS.md ("Module-owned bundles").

- **The bundle:** `deploy/bundle.yaml` is generated by the storefront's `scripts/render-module-bundle.sh` from `deploy/install.yaml`. It pins every container image to `tag@sha256` (the lookup is anonymous, so it also proves the images are public). Never edit it by hand: change the manifests and render again at the next release. Between releases it stays at the last release, while `deploy/` on `main` may move ahead.
- **The rows** (one per OpenShift minor) keep the plain combined tag in `image` and add `gitRef: v<version>`, `deployURL` (the raw GitHub URL of `deploy/bundle.yaml` at the 40-hex commit the tag names), `deploySHA256` (the file's sha256) and `minStorefront: "1.7.0"`. Both rows share the bundle, so the `-ocp4.21` and `-ocp4.22` plugin tags must be the same build (the render script refuses otherwise).
- **The storefront's copy is frozen:** its `catalog/deploy/oct-banner.yaml` stays at 1.2.0, which the older rows still install from. Never regenerate it or bump its image.
- **A published release never changes:** never move a tag and never change a published row; fix a mistake with a new version.
- **Module CI** (the `module-bundle` job in `.github/workflows/ci.yml`, the storefront's reusable `module-bundle.yml`; the guide's [4.1](https://github.com/openshift-community-tools/oct-storefront/blob/main/docs/extension-standard.md#41-without-a-cluster)): on every pull request it checks `deploy/` against `spec.security` in the storefront's `catalog/tools/oct-banner.yaml` and the module rules, so a change beyond the declaration fails here, not in the catalog pull request. If the tool really needs more, widen `spec.security` in a storefront catalog pull request first, then rerun. On a `v*` tag it also checks the release bundle (committed, pinned, public, the tag's version, no drift from its sources) and puts its sha256 and the catalog rows in the job summary. Locally, from a storefront checkout: `yarn check-module --tool oct-banner --module <this repository>` (add `--tag v<x.y.z>` with the tag checked out).

**Steps (maintainers):**

1. **Bump** the version: `package.json` in both places, the plugin image in `deploy/install.yaml`, README and this file.
2. **Publish images:** `oct-banner:<version>-ocp4.22` and `-ocp4.21` on one digest, public. Never overwrite a published tag.
3. **Render** from a clean checkout (needs git, Python 3 with PyYAML and `skopeo`; no credentials):

   ```bash
   <storefront>/scripts/render-module-bundle.sh --tool oct-banner --version <x.y.z> \
     deploy/install.yaml
   ```

   It writes `deploy/bundle.yaml` and prints its sha256. It never builds, pushes, commits or tags.
4. **Commit** `deploy/bundle.yaml` alone, open a pull request and squash-merge it.
5. **Tag** `v<x.y.z>` (annotated) on the squash commit and push the tag. Never create a branch with that name. Module CI runs on the tag and must pass; its summary shows the sha256 and the rows.
6. **Render again** with the same command, with `main` checked out at that commit: it prints the two catalog rows.
7. **Catalog pull request** in the storefront, from the checkout you rendered with: add the rows at the top of `versions` in `catalog/tools/oct-banner.yaml` (keep the older rows), run `python3 scripts/gen-catalog.py`, `yarn security-check --strict --local-bundles`, `scripts/validate-catalog.sh` and `yarn verify` (guide, 3.7, step 7). Then a maintainer seeds the public API; clusters on storefront 1.7.0 or later see the release within their one-hour sync.

**Limits of the storefront's apply engine** for anything in the bundle: never change an existing binding's `roleRef` or a Deployment's selector, use only kinds the storefront can apply, and put nothing in a namespace a cluster may lack. On update the bundle wins, except for the guide's preserve list ([section 5](https://github.com/openshift-community-tools/oct-storefront/blob/main/docs/extension-standard.md#5-updating-an-existing-extension)); objects a release drops stay on clusters.

## Verify

```bash
yarn install
yarn verify   # ts-check, check-i18n, check-repo, unit tests (vitest), build (same as CI)
```

`yarn check-i18n --fix` adds missing translation keys. Contributor workflow and the maintainer-only release steps: [CONTRIBUTING.md](CONTRIBUTING.md).

Do not `oc apply` or push images unless asked.
