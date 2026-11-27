# Source publishing notes

- Local project folder: `SPACETV_APK`.
- GitHub repository: `shipella/SPACE-TV` (public).
- Existing remote history is preserved; no force push is used.
- This clean publishing checkout is separate from the original application folder.
- Local dependencies, build outputs, environment secrets, signing keys and user sessions are excluded.
- Required vendored runtime libraries and assets are retained; do not delete `vendor/` simply because it contains third-party code.
- Source credentials discovered by the audit are replaced in this checkout only. Consult the sanitization list below, supply your own service configuration locally, and do not commit real values.
- No application feature changes or fresh mobile builds are part of this source-import task.
- Existing remote history may already contain generated files or credentials; removing files in a new commit does not erase old history. Rotate previously exposed keys and discuss a separate history cleanup if needed.
- Keep an off-machine backup of Android and Samsung signing keys.

## Sanitization list

- `lib/tmdb.ts`: embedded credential(s) replaced; supply your own local configuration.
