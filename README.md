# Banner (OpenShift Community Tools)

**Community project. Not officially supported by Red Hat.**

Standalone OpenShift Console plugin that shows and customizes the OpenShift Console banner, logo, and branding. Change text, colors, and console appearance. It reads and writes `ConsoleNotification` (`console.openshift.io/v1`).

- **Plugin ID:** `oct-banner`
- **Image:** `quay.io/<org>/oct-banner:1.2.2-ocp4.22` and `:1.2.2-ocp4.21` (`<semver>-ocp<major.minor>`; always publish both minors)
- **Route:** `/community-tools/management/banner`
- **Git branch:** `main` / optional `ocp-4.22` when PF/API differ

This is **not** the Community Tools catalog; hubs live in [oct-storefront](https://github.com/openshift-community-tools/oct-storefront). Open from **Community Tools → Management** after the storefront and this plugin are enabled.

Validated on OpenShift **4.22** (PatternFly 6).

## What it does

The OpenShift Console top bar comes from cluster-scoped `ConsoleNotification` objects. This page:

1. Shows whatever banner is already set (text, colors, resource name).
2. Lets you edit text, background color, and text color, with a live preview.
3. Applies the change with your console user (cluster-admin typically).
4. Creates a notification named `oct-banner` (labelled `communitytools.io/extension: oct-banner`) when the tool has none yet. It does **not** hardcode cluster names or lab text.
5. Edits and removes only its own notifications. Banners from other owners are listed read-only. An unlabelled `oct-banner` made by an older version still counts as its own and gets the label the next time you apply.

### Console Branding (v1.1.0)

A new **Console Branding** card lets you:

- Upload a custom logo image (PNG, SVG, or JPEG) that replaces the default OpenShift logo in the Console masthead.
- Set a custom product name displayed alongside the logo.
- The logo is stored in the `custom-console-logo` ConfigMap in `openshift-config`, labelled `communitytools.io/extension: oct-banner`, and referenced from `spec.customization` of the Console operator config (`consoles.operator.openshift.io/cluster`).
- Changes are applied cluster-wide.
- **Reset to default** removes the product name and this tool's logo from `spec.customization` and deletes the `custom-console-logo` ConfigMap.

The tool owns `custom-console-logo` by name, labelled or not: uploading overwrites it and Reset deletes it. Don't use that name for a logo you manage yourself. A logo that points at any other ConfigMap was set outside the tool; Reset leaves it in place, and uploading a new logo only switches the reference to the tool's ConfigMap.

## Upgrade notes

Changes in 1.2.2:

- **The page opens on OpenShift 5.0.** On OpenShift 5.0 the Banner page crashed with "Cannot read properties of undefined (reading 'json')": the console now reports "no error" from a resource watch as `undefined`, and the page read an error code from it. Nothing else changes.

Changes in 1.2.0:

- **Banners not created by the tool are read-only.** The page edits and removes only its own banners: those labelled `communitytools.io/extension: oct-banner`, plus an unlabelled `oct-banner` from an older version (it gets the label on the next Apply). Other `ConsoleNotification` objects are listed read-only. If the tool has no banner yet, **Apply** creates its own `oct-banner` next to them instead of changing an existing one.
- **Logo Reset keeps logos set outside the tool.** Reset removes `customLogoFile` only when it points at `custom-console-logo`, checked again on the server: if someone changed the logo after the page loaded, Reset changes nothing and says so. A `custom-console-logo` created by an older version without the label is still the tool's, so Reset deletes it as before.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md): setup, `yarn verify`, testing on your own cluster, the project rules and what maintainers do at release.

Do **not** hardcode environment-specific values (banner copy, lab hostnames, StorageClasses, networks). Read the live `ConsoleNotification`. See the guide's rule ([8.6](https://github.com/openshift-community-tools/oct-storefront/blob/main/docs/extension-standard.md#86-no-environment-hardcoding)).

## Build

```bash
yarn install
yarn build
```

## Catalog

The catalog entry lives in the storefront, in [`catalog/tools/oct-banner.yaml`](https://github.com/openshift-community-tools/oct-storefront/blob/main/catalog/tools/oct-banner.yaml), and each release from 1.2.1 on publishes its own install bundle, `deploy/bundle.yaml`, rendered from `deploy/install.yaml` with the image pinned by digest (AGENTS.md, "Releasing"). The storefront's bundled `catalog/deploy/oct-banner.yaml` stays at 1.2.0 for the older rows. Never catalog a (version, OpenShift minor) row unless that exact tag is public.

## Deploy

`deploy/install.yaml` is for cluster-admin. Do not `oc apply` unless asked. Prefer storefront **Add** once the catalog tile and image tag exist.
