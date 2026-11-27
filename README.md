# Space TV — Mobile

A mobile television application workspace containing a Next.js/Capacitor client and a Flutter implementation.

**Author / project developer:** [Brian Shipella](https://github.com/shipella)  
**Developer signature:** **SHIPELLA.STUDIO**

[Portfolio](https://shipella.github.io/#page4) · [Repository](https://github.com/shipella/SPACE-TV)

## Screenshots

Images below come from the supplied project screenshot folder. They may include design references or earlier versions; packaging does not establish that each image represents the latest binary.

<a href="SCREENSHOTS/HOME%20SCREEN.png"><img src="SCREENSHOTS/HOME%20SCREEN.png" alt="Space TV — Mobile — supplied preview 1" width="260" loading="lazy"></a>
<a href="SCREENSHOTS/ONBOARDING%202.jpeg"><img src="SCREENSHOTS/ONBOARDING%202.jpeg" alt="Space TV — Mobile — supplied preview 2" width="260" loading="lazy"></a>
<a href="SCREENSHOTS/ONBOARDING.jpeg"><img src="SCREENSHOTS/ONBOARDING.jpeg" alt="Space TV — Mobile — supplied preview 3" width="260" loading="lazy"></a>
<a href="SCREENSHOTS/SEARCH%20PAGE%20%26%20filter.webp"><img src="SCREENSHOTS/SEARCH%20PAGE%20%26%20filter.webp" alt="Space TV — Mobile — supplied preview 4" width="260" loading="lazy"></a>
<a href="SCREENSHOTS/TMDB%20tiles.jpeg"><img src="SCREENSHOTS/TMDB%20tiles.jpeg" alt="Space TV — Mobile — supplied preview 5" width="260" loading="lazy"></a>
<a href="SCREENSHOTS/favorites.jpeg"><img src="SCREENSHOTS/favorites.jpeg" alt="Space TV — Mobile — supplied preview 6" width="260" loading="lazy"></a>
<a href="SCREENSHOTS/hero%20section%20and%20tv%26moveis%20cards.jpeg"><img src="SCREENSHOTS/hero%20section%20and%20tv%26moveis%20cards.jpeg" alt="Space TV — Mobile — supplied preview 7" width="260" loading="lazy"></a>
<a href="SCREENSHOTS/live%20scrore.jpeg"><img src="SCREENSHOTS/live%20scrore.jpeg" alt="Space TV — Mobile — supplied preview 8" width="260" loading="lazy"></a>

[Browse all supplied screenshots](SCREENSHOTS/)

## Local setup

```powershell
npm ci
npm run dev
# Flutter implementation:
# cd flutter_spacetv
# flutter pub get
# flutter run
```

Dependencies are restored from the committed manifests and lockfiles. Internet access is required for dependency downloads and any external services used by the application. Local SDK paths, real environment files, account sessions and signing credentials are intentionally excluded.

## Repository contents

Source, required application assets, dependency manifests/lockfiles, tests and project screenshots are versioned. Generated dependency folders, build outputs, caches, temporary files and installer binaries are not.

APK / AAB / WGT downloads belong in [GitHub Releases](https://github.com/shipella/SPACE-TV/releases), not Git source history. Release availability and verification are recorded separately; this source import is not a claim that every app was freshly built or device-tested.

See [publishing and configuration notes](PUBLISHING.md) before rebuilding or updating this repository.

## Project notes

[Original project documentation](docs/PROJECT-NOTES.md) is preserved, including existing acknowledgements and limitations.

## Archived package status

- `SpaceTv-Mobile.apk`: held — Embedded credential pattern in 1 package members; requires owner review/rebuild; Does not verify with the standing Shipella upload certificate.
- `SpaceTv-Flutter.apk`: held — Embedded credential pattern in 3 package members; requires owner review/rebuild; Does not verify with the standing Shipella upload certificate.

No fresh build, app-store approval or new on-device test is claimed. See `RELEASE-STATUS.json` for checksums and verified package metadata.

## Credit and licensing

Maintained and organized by **Brian Shipella — SHIPELLA.STUDIO**. Existing third-party authorship, trademarks, dependency licenses and attribution are preserved. A project credit does not transfer ownership of third-party assets or imply affiliation with external services. Where no license is supplied, no new reuse license is granted by this import.
