# JellyKit feature inventory

Snapshot reviewed on 3 December 2026. All 546 canonical English tool pages were fetched. The same IDs occur in the English sitemap and the category cards. The 694 category memberships include cross-listed tools. The eight languages in the sitemap represent localized routes. [Directory](https://jellykit.site/) · [Sitemap](https://jellykit.site/sitemap.xml)

## Tool families

| Inventory and acceptance plan | Source memberships | Registered routes in this category |
| --- | ---: | ---: |
| [Images](features/images.md) | 99 | 99 |
| [PDF](features/pdf.md) | 61 | 61 |
| [Data](features/data.md) | 38 | 38 |
| [Developer](features/developer.md) | 134 | 134 |
| [Text](features/text.md) | 68 | 68 |
| [Design](features/design.md) | 45 | 45 |
| [Files](features/files.md) | 17 | 17 |
| [Utilities](features/utilities.md) | 90 | 90 |
| [Business](features/business.md) | 32 | 32 |
| [Social](features/social.md) | 33 | 33 |
| [Security](features/security.md) | 36 | 36 |
| [Media](features/media.md) | 41 | 41 |

## Current implementation

The local registry exposes 546 distinct source IDs. 546 source routes have rendered empty-state control observations. Full tool parity requires exercising file-loaded states, individual controls, persistence, fidelity and export.

Every directory ID currently resolves to an implementation. Consult the feature acceptance checks and documented gaps for functional parity.


## Other product surfaces

Home supports open, drop, paste, command search, recent and favorite tools. Category directories expose recommended, popular, recent and alphabetical sorting plus input-type filters. Editors show related actions, local processing state and download controls. Settings cover theme, sidebar density, recent metadata, optional retained copies, tool history and erasure. The privacy center reports storage, offline status and browser capabilities. Contact and financial support are external destinations. Career is a sponsored opportunity outside the processor catalog. [Settings](https://jellykit.site/settings/) · [Privacy](https://jellykit.site/privacy/) · [Career](https://jellykit.site/career/)

## Reproduction

The inventory script reads the category pages under .audit and deduplicates by canonical URL. fetch-tools.mjs collects the static tool pages. inspect-pages.mjs visits the public pages and samples visible controls. registry-check.mjs reads the active local app registry in Chromium. feature-report.mjs compares those observations and generates this directory. The audit cache is development-only and excluded from the app build.
