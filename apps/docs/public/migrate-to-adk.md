<!-- vale Vale.Spelling = NO -->
<!-- vale Microsoft.HeadingAcronyms = NO -->
<!-- vale Microsoft.Terms = NO -->
<!-- vale Microsoft.GeneralURL = NO -->

# Migrate a ProofKit Web Viewer Project to an ADK Web Viewer App

Convert the ProofKit Vite web viewer in the current Git repository into an ADK project and web viewer app. Preserve a standalone root app in a temporary `proofkit-backup/` staging directory; when the app is already a package inside a monorepo, leave it in place and use that package as the migration source. Then run `adk init` at the repository root and let it discover the FileMaker candidates before selecting or asking about a target. Run `adk connect` before the deep read-only inventory so `adk.json` records the FileMaker target and account name and later commands can reuse Keychain credentials. After inventory and one approval gate, let ADK create `webviewer-apps/<app-name>`, migrate the source application into it, and update application-owned FileMaker scripts in place for ADK's runtime contract. Don't create duplicate wrapper scripts.

Source preparation, `adk init`, and `adk connect` happen before the approval gate; they don't modify FileMaker schema or data. After the authenticated read-only inventory, ask once for backup confirmation and permission to execute the complete migration. Then continue through `adk app add`, app changes, FileMaker script edits, write-flow tests, and browser verification without asking for routine approvals again.

## Inputs

- ProofKit repository: the current working directory
- FileMaker file: let `adk init` discover the candidates; use repository evidence only to disambiguate its results
- ADK file key: optional override; otherwise accept the key ADK derives from the FileMaker filename
- ADK app name: optional override; otherwise derive it from the original `package.json` name

These are discovery outputs, not a form the user must fill out. Never begin by announcing “missing required inputs” or asking for the FileMaker target, file key, and app name as a bundle. Run `adk init` before asking about the FileMaker file and use what it discovers. Ask one narrow question only when its candidates can't be resolved from repository evidence.

## Use the installed ADK instructions

Read these installed files from start to finish before running ADK or `filemaker` commands:

```text
$HOME/Library/Application Support/ADK/agent-plugin/skills/adk-project-setup/SKILL.md
$HOME/Library/Application Support/ADK/agent-plugin/skills/adk-webviewer-app/SKILL.md
$HOME/Library/Application Support/ADK/agent-plugin/skills/fm-cli/SKILL.md
$HOME/Library/Application Support/ADK/agent-plugin/skills/filemaker-standards/SKILL.md
$HOME/Library/Application Support/ADK/agent-plugin/skills/filemaker-help/SKILL.md
```

If these installed instructions are missing or unreadable, you can't proceed with the migration. Ask the user to install ADK, pointing them to https://www.claris.com/filemaker/agentic-development/ for access, then stop. Don't inventory missing paths, troubleshoot the installation, or substitute instructions from a cached Codex plugin, another checkout, or memory.

Follow the references those skills require. Resolve the active FileMaker standards before editing scripts.

These instructions are written for macOS. `adk` may not be on the shell `PATH`; when it isn't, invoke it through its Application Support path. The FileMaker CLI, `filemaker`, is normally on the user `PATH` and should be invoked by name:

```sh
ADK_BIN="$(command -v adk || echo "$HOME/Library/Application Support/ADK/bin/adk")"
if [ ! -x "$ADK_BIN" ] || ! command -v filemaker >/dev/null 2>&1; then
  echo "Install ADK before continuing" >&2
  exit 1
fi
"$ADK_BIN" --version
filemaker --version
```

This guide targets ADK 0.18 or later. If `adk --version` reports an older release, ask the user to run `adk upgrade` (or the ADK installer) and wait for them to confirm; don't upgrade on their behalf.

Redeclare `ADK_BIN` in every new shell process that uses it. Don't add ADK to the user's global `PATH`, and don't invoke the internal `fm-cli` or `adk-darwin-*` binaries directly.

## Operating rules

- Work in the current Git repository. Don't create a sibling migration project or a second Git repository.
- Preserve unrelated and pre-existing working-tree changes. Record the initial status and keep the migration diff scoped.
- Before the deep inventory, choose the source mode: stage a standalone root app in `proofkit-backup/`, or leave an existing monorepo package in place. Then initialize ADK and connect the FileMaker file.
- Use `adk init . --no-git` so the existing repository remains authoritative and ADK performs its built-in FileMaker discovery. Then ensure `adk connect` runs explicitly once so the target and account name are recorded before any `filemaker` inventory calls.
- Use `adk app add --no-commit` so the scaffold doesn't commit in the middle of the migration.
- Let ADK create its manifest, app, vendored package, components, and app layout. In an existing monorepo, merge ADK's workspace requirements into the established root files.
- Move or merge application files from the resolved source app into the generated ADK app. Keep the source intact until the migrated app verifies, then remove only files proven obsolete or superseded.
- Update application-owned FileMaker wrappers in place. Preserve their names and FileMaker-side callers. Don't create parallel or suffixed ADK copies.
- Repoint calls to ProofKit add-on scripts to independently verified ADK equivalents. Keep the ProofKit add-on installed until the migrated app passes automated verification and the user verifies it in FileMaker.
- After the user verifies the migrated app, inspect and remove its confirmed ProofKit deployment data from FileMaker persistent data with `filemaker`, then have the user uninstall the ProofKit add-on from the FileMaker file.
- Use `filemaker update:script` step edits addressed by `uuid`, with a current `token` and `expect` checks. Never replace an existing script's whole `body`.
- `filemaker` writes scripts but never runs them. Run a script with `adk script run`, which performs it in the file FileMaker Pro has open over Agent Access and prints its `Exit Script` result.
- Agent Access must be on in FileMaker Pro 26.1.1 or later (**Tools → Agentic Development Kit → Manage Agent Access**, port 19080). `adk init`, `adk connect`, `adk script run`, `adk typegen`, and the dev server's `fmBridge()` all depend on it. If ADK reports nothing open, tell the user "Agent Access doesn't appear to be enabled in FileMaker Pro" and ask them to turn it on.
- For every protected-file `filemaker` run, reuse the exact `target` and `username` stored in `adk.json` with `--keychain --prompt`. When the file's entry records `credentialsFrom`, use that file's username and also pass `--credentials-from=<that file's target>`. The prompt is fallback only; repeated password windows are a connection or Keychain problem to resolve before continuing.
- Dry-run every FileMaker write batch, require `"errors":0`, apply it, require `"rolledBack":false`, and verify from a fresh `filemaker` process.
- Clean up every dev server or watcher started during the migration.

Stop only when the target changes, the backup isn't confirmed, the user can't confirm that every user runs FileMaker Pro 26.1.1 or later, credentials or a FileMaker lock require human action, a tool reports an unknown write outcome, a required operation is unsupported, or the migration has reached the required final user-verification and add-on-uninstall checkpoint. A failed check inside the approved migration scope is work to fix, not a reason to ask permission again.

## 1. Inspect the repository and choose the source mode

Start with lightweight repository inspection. Locate the ProofKit app, its package, and the workspace root. Don't try to discover the FileMaker target yourself and don't run the deep FileMaker inventory yet:

```sh
ADK_BIN="$HOME/Library/Application Support/ADK/bin/adk"
pwd
git rev-parse --show-toplevel
git status --short
proofkit --version
"$ADK_BIN" --version
uname -s
node -v
pnpm -v
rg --files \
  -g 'proofkit.config.json' -g 'proofkit.json' \
  -g '!node_modules/**' -g '!.git/**'
rg --files --hidden \
  -g 'AGENTS.md' -g 'CLAUDE.md' \
  -g '!node_modules/**' -g '!.git/**'
sed -n '1,260p' package.json
if [ -f pnpm-workspace.yaml ]; then sed -n '1,260p' pnpm-workspace.yaml; fi
if [ -f pnpm-workspace.yml ]; then sed -n '1,260p' pnpm-workspace.yml; fi
```

Select the ProofKit config that belongs to the app being migrated and set its directory as the original source app directory. When both config names exist in that directory, `proofkit.config.json` wins. When several ProofKit apps exist, use repository context to identify the intended one and ask the user to choose only when more than one remains equally plausible. When none exists, stop and ask which file defines the project. Confirm that the selected config has `appType: "webviewer"`; stop with a compatibility report for browser and Next.js projects.

Before moving or generating files, read every root-level and source-app-level `AGENTS.md` and `CLAUDE.md` that governs the ProofKit app. Record each file's scope and preserve its project-specific instructions for the merge in section 2.

Read the selected app's `package.json` name and derive the **suggested** ADK app name:

1. Remove an npm scope. `@acme/inventory-viewer` becomes `inventory-viewer`.
2. Convert the remainder to kebab-case.
3. Use a user-supplied override as the **resolved** name; otherwise use the suggestion.
4. Report the source package name, suggested name, and resolved name separately.

Check collisions using the resolved name. Ask for another name only when the resolved `webviewer-apps/<name>` already exists or the package has no usable name.

Choose one source mode and record `<source-app-dir>` for every later phase:

| Repository shape | Source mode |
|---|---|
| The ProofKit app is the repository-root package and the root isn't already a monorepo workspace | **Standalone:** move the app into `proofkit-backup/`; that directory becomes `<source-app-dir>`. |
| The ProofKit app is already a package in an existing monorepo | **Monorepo:** leave the package where it is; its existing directory is `<source-app-dir>`. |

An existing monorepo is evidenced by its root workspace configuration and the selected app already being one of its packages. A repository isn't a monorepo merely because it has subdirectories or a root `package.json`.

### Standalone source

Create `proofkit-backup/` and move the existing application into it. This produces a clear ADK project root while keeping the original application available as the migration source. This local, reversible staging step doesn't authorize FileMaker writes.

Move all application-owned source and configuration, including when present:

- `package.json` and the package-manager lockfile;
- ProofKit configuration files;
- `src/`, `public/`, tests, and static assets;
- Vite, TypeScript, lint, formatting, test, and build configuration;
- app-specific scripts, generated clients, typegen overrides, and environment examples.
- root `AGENTS.md` and `CLAUDE.md` when they govern the standalone app rather than unrelated repository administration.

The existing `.git/` directory must remain at the repository root throughout the migration. Never move, copy, recreate, or initialize Git metadata inside `proofkit-backup/`. Also don't move `proofkit-backup/` itself or unrelated repository-level documentation and administration files. Preserve the initial `.gitignore` and any repository instructions long enough to merge their still-applicable rules into the ADK project. When ownership is uncertain, leave the file in place and record it for the migration report instead of guessing.

The staging directory must not already exist or contain files. If it does, stop and ask whether it belongs to an earlier migration. Don't merge into or overwrite an existing backup.

Use `git mv` for tracked files and a normal move for untracked application files so local changes are preserved. Move an explicit inventory of paths; don't use a wildcard or filesystem-wide sweep. Then verify:

```sh
cd "<absolute-proofkit-repository-path>"
test -f proofkit-backup/package.json
test ! -f package.json
git status --short
sed -n '1,260p' proofkit-backup/package.json
```

Keep `proofkit-backup/` intact until ADK has created the destination app. During migration, move or merge files out of it only after identifying the ADK-owned destination file that must be preserved. Never delete a staged file merely because ADK generated a file with the same name.

### Monorepo source

Leave the existing package, root `package.json`, lockfile, workspace manifest, shared configuration, and Git metadata in place. The original package is the migration source, so creating `proofkit-backup/` would add an unnecessary duplicate. Record its current workspace membership and run its existing typecheck, tests, and build in place for the baseline.

Initialize ADK at the monorepo root. ADK will create the destination separately at `webviewer-apps/<resolved-adk-app-name>`. Preserve the monorepo's package-manager and workspace conventions; later steps must register the generated app with the existing workspace when ADK's directory isn't already matched.

## 2. Initialize ADK, discover the file, and establish credentials

Initialize ADK at the repository root as soon as the source mode is prepared. Let `adk init` perform FileMaker discovery and connect the first file automatically when exactly one file is open. `adk init` never prompts, and a connect failure doesn't fail it. If `adk.json` already exists, validate that it belongs to this migration instead of recreating it.

```sh
ADK_BIN="$HOME/Library/Application Support/ADK/bin/adk"
cd "<absolute-proofkit-repository-path>"
if [ ! -f adk.json ]; then
  "$ADK_BIN" init . --no-git
fi
sed -n '1,260p' adk.json
"$ADK_BIN" standards
```

### Merge existing agent instructions

`adk init` writes its project instructions into the root `AGENTS.md` between `<!-- BEGIN:filemaker-agent-rules -->` and `<!-- END:filemaker-agent-rules -->`. When an `AGENTS.md` already exists, init appends that block to the end of it; when a `CLAUDE.md` already exists, init adds an `@AGENTS.md` import to it. `adk update` later replaces everything between the markers with the current ADK rules, so anything written inside them will be lost.

In standalone mode the original root `AGENTS.md` and `CLAUDE.md` may have moved into `proofkit-backup/` before init ran. Merge instructions according to their scope:

1. Keep every applicable project-specific rule from the original root `AGENTS.md` and `CLAUDE.md`, placed **outside** the ADK marker block.
2. Don't edit, reorder, or duplicate the content inside the ADK marker block. Where an original rule only restates an ADK rule, drop the original instead of copying ADK text out of the block.
3. Prefer the root `AGENTS.md` as the single source of truth. If the original `CLAUDE.md` has unique rules, merge them into `AGENTS.md` and leave `CLAUDE.md` as the `@AGENTS.md` import. Remove a duplicate import if init added one next to an existing import. Preserve another established import convention only when both agents still reach the complete merged instructions.
4. Keep source-app-only rules scoped to `<source-app-dir>` for the app-level merge in section 7. Don't promote package-specific commands or conventions to the repository root.
5. If two applicable rules directly conflict and repository context doesn't resolve them, show the exact conflict and ask one narrow question. Otherwise complete the merge without another approval.

Re-read the merged files and inspect `git diff` to verify that no original or ADK rule disappeared, the marker block is intact, and the files contain no circular imports.

Read the merged root `AGENTS.md` and every standards file reported by `adk standards` before continuing.

Treat the `adk init` output and `adk.json` as the authoritative discovery result:

| Init result | Action |
|---|---|
| One file was connected automatically | Read its exact key and target from `adk.json`, then explicitly reconnect that target once to establish credentials and Agent Access. |
| Several candidates were reported | Correlate those exact candidates with the source ProofKit config, package name, scripts, environment examples, and repository name. Run the exact `adk connect` command emitted by init when one clearly matches; otherwise ask the user to choose only from those candidates. Prefer an `fmnet://` target over a local `.fmp12` path for a file FileMaker Pro already has open. |
| No candidate was reported | Follow init's next step. If it says nothing is open, ask the user to open the intended file or enable Agent Access, then rerun ADK discovery before requesting a path or URL. |
| An existing `adk.json` already names the intended file | Validate it, then explicitly reconnect its exact target once. |

Don't separately scan the filesystem, query FileMaker's Agent Access endpoint, or run `adk connect --suggest` before `adk init`. Those duplicate ADK's discovery and can make the agent ask questions before ADK has supplied its candidates.

Ensure `adk connect` runs explicitly once before any authenticated `filemaker` inventory. When init connected a file automatically, reconnect the exact manifest target while preserving its key:

```sh
ADK_BIN="$HOME/Library/Application Support/ADK/bin/adk"
cd "<absolute-proofkit-repository-path>"
"$ADK_BIN" connect "<exact target from adk.json>" --name "<existing file key>"
# Or run the exact adk connect command emitted by init when it needed a selection.
```

Don't ask for a FileMaker username or password in chat, and don't stop to ask for an account name. `adk connect` is the only ADK command that asks for credentials: when the Keychain has no working password, `filemaker` shows a native window for the account and password, checks them against the file, and records the account in `adk.json`. Connect then asks FileMaker Pro for its Agent Access grant; when the Keychain holds a working `[Full Access]` password, the grant is taken silently. Don't promise a dialog. Before running connect, tell the user one line: "If a dialog pops up in FileMaker Pro, please enter your credentials." Then wait for the command to finish.

If a local `.fmp12` path target fails with DBError 803, rerun `adk connect "fmnet://localhost/<FileName>"` before diagnosing anything else. For a multi-file solution, connect may also record related files with `credentialsFrom`; connect only the files this migration needs, or pass `--single-file`.

Read `adk.json` after connecting. Record its actual file key, exact `target`, and `username`. A protected file isn't ready for inventory until `adk.json` contains the account name used by the successful connection. If it is absent, rerun `adk connect` for that exact target and finish the native prompt; absence is acceptable only when the connection confirms that the file is unprotected. Outside the reconnect shown above, pass `--name` only for a resolved key collision or an explicit user override.

Run `adk doctor --json` and confirm the Agent Access grant. Establishing the project connection and credentials isn't permission to change FileMaker schema or data; don't run `adk app add` or any `filemaker` write operation yet.

## 3. Run the authenticated read-only inventory

Treat `<source-app-dir>` from section 1 as the source application for all code inspection and baseline checks. Inventory:

- all `@proofkit/*` dependencies and imports;
- every FileMaker script called from application code or generated clients;
- every called script supplied by the ProofKit add-on, distinguished from application-owned scripts;
- each call's parameter and result shapes;
- every FileMaker-side caller of an application-owned wrapper;
- all typegen layouts, output paths, and override files;
- aliases, wrappers, or subclasses of `WebViewerAdapter`;
- custom Vite plugins and build scripts;
- development fallbacks that can bypass FileMaker;
- an unscoped read-only persistent-data listing, including exact `(instance, key)` pairs that may contain the deployed ProofKit app;
- write and external-side-effect flows, including affected records, uploads, email, SMS, payments, and their safe test inputs and cleanup.

Use the exact target spelling and username recorded by `adk connect` for every protected-file read:

```sh
filemaker \
  --file="<exact target from adk.json>" \
  --username="<username from adk.json>" \
  --keychain --prompt \
  <read-only-operations.ndjson>
```

`--prompt` is a fallback for a missing or invalid Keychain credential, not the normal interaction for every command. If credential windows recur, pause the inventory and compare the command with `adk.json`: the target string must match exactly, the username must be present and identical, Keychain access must be allowed, and the saved credential must still be valid. If needed, run `adk connect` once more for that exact target and complete its native prompt. Don't make the user re-enter a password across a series of read-only commands or ask them for it in chat.

Run the source app's existing typecheck, tests, and build from `<source-app-dir>` when those scripts exist. In a monorepo, use the repository's existing filtered workspace commands. Record failures as the baseline. Don't auto-fix or reformat the source.

The inventory is complete only when it includes the script and persistent-data reads needed to populate the single authorization prompt below. Read-only `filemaker` operations may require a full-access account, but they don't authorize or perform FileMaker mutations.

## 4. Ask once before FileMaker writes and app provisioning

After the authenticated read-only inventory, ask one combined question:

> I found `<count>` application-owned FileMaker scripts to update in place, these write or external-side-effect flows to test: `<list with safe test inputs and cleanup>`, and these possible ProofKit deployment entries in persistent data: `<exact instance and key pairs, or none>`. Before I continue, confirm that everyone who opens this solution runs FileMaker Pro 26.1.1 or later (the migrated Web Viewer app breaks on older versions), confirm that `<FileMaker target>` has a current restorable backup or is a disposable copy, and authorize me to complete the migration end-to-end, including provisioning the ADK web viewer app, editing those existing scripts, exercising the listed flows, and deleting only confirmed ProofKit deployment entries after you verify the migrated app. At the end, I will ask you to verify the app and uninstall the ProofKit add-on; otherwise I will continue without asking for routine migration approvals.

Include every known side effect in this one prompt. Never drop the FileMaker Pro 26.1.1 confirmation from it. If a flow needs a test recipient, account, record, or cleanup value, request it in the same question. Don't split backup confirmation, app provisioning, script authorization, write-flow authorization, and confirmed persistent-data cleanup authorization into separate prompts.

After confirmation, proceed through all remaining phases without asking again for each script, batch, call-site edit, or write-flow test. FileMaker's native credential or Agent Access windows aren't new approval gates; tell the user when one is waiting and continue after they answer it.

## 5. Plan the ProofKit-to-ADK contracts

Use these contracts when migrating the source app and editing FileMaker scripts in later phases. Don't change application files or FileMaker scripts in this planning phase.

ProofKit and ADK use different FileMaker script contracts:

| Concern | ProofKit | ADK |
|---|---|---|
| Host call | `FileMaker.PerformScript`, then FileMaker calls back into the page | `FileMaker.PerformScriptAsync`, which resolves with the script's result |
| Script parameter | `{ data: <payload>, callback: { fetchId, fn, webViewerName } }` | The payload is the top-level JSON value; a string is passed through verbatim |
| Script result | Sent back through `PK_send_callback` / `SendCallback` | `Exit Script [ Result ]` on every exit path; an empty result resolves as `undefined`, and a non-JSON result is returned as a string |
| `setWebViewerName()` | Selects the callback target | Compatibility no-op |
| Minimum FileMaker Pro for users | Any version the ProofKit add-on supports | 26.1.1 or later on every machine that opens the app; on older versions `fmFetch` rejects and the Web Viewer app breaks |

Current ADK `fmFetch` handles result transport and parsing. Preserve the value and shape the app expects; don't reproduce its internal Promise, callback, or parsing behavior in migrated application code.

The FileMaker Pro 26.1.1 requirement is a hard gate, confirmed in the section 4 approval question. If the user says anyone who opens the solution runs an older FileMaker version, or can't confirm, stop the migration: it would break their Web Viewer app for those users.

For every application-owned wrapper, keep its name and edit it in place:

- read `Get ( ScriptParameter )` once;
- accept the ADK payload at the top level;
- remove the ADK path's dependency on `callback`, `PK_send_callback`, and the web viewer object name;
- return the result with `Exit Script [ Result ]` on every exit path, including error paths, so the call never hangs or resolves empty by accident;
- preserve the exact app-facing result value and shape, following the installed ADK `fmFetch` contract;
- use a named off-screen window, closed on every exit path, when FileMaker context is required;
- use `Perform Script on Server` with wait-for-completion only when the behavior is server-safe.

Before changing a result contract, inspect FileMaker-side and remaining ProofKit callers. When an old caller still needs the ProofKit envelope, make the same script dual-contract instead of creating a duplicate: detect the callback envelope, preserve the legacy callback branch for that caller, and use top-level input plus the ADK `fmFetch` contract for ADK calls. The migrated browser path must never enter the ProofKit callback branch.

Use these source and add-on mappings:

| ProofKit source | ADK destination |
|---|---|
| `@proofkit/fmdapi` | `@adk/fmdapi` |
| `@proofkit/webviewer` | `@adk/fmdapi` |
| `@proofkit/webviewer/adapter` | `@adk/fmdapi/adapter` |
| `@proofkit/webviewer/commands` | `@adk/fmdapi/commands` |
| `@proofkit/webviewer/react` | `@adk/fmdapi/react` |
| `@proofkit/webviewer/vite-plugins` | `@adk/fmdapi/vite` |
| `proofkit deploy` | `adk deploy` |
| ProofKit typegen | `adk typegen` |
| `PK_execute_data_api` | `ADK_execute_data_api` |
| `PK_execute_sql` | `ADK_execute_sql` |
| `PK_container_upload` | `ADK_container_upload` |
| `PK_deploy_html` | `adk deploy` |

`PK_execute_sql` must migrate to `ADK_execute_sql`. Verify the ADK script and its request/result contract first, then change the application call site. Apply the same verify-then-repoint rule to every ADK equivalent of a ProofKit add-on script.

Review adapter aliases, custom data sources, deep `/dist` imports, custom FileMaker callbacks, and code that depends on layout, found-set, record, global-variable, or web viewer-name state. ADK typegen imports `WebViewerAdapter` from the `@adk/fmdapi` barrel; preserve intentional interception with a reviewed barrel shim or alias and re-check it after typegen.

## 6. Add the ADK web viewer app

After the user confirms the backup and authorizes FileMaker writes, validate the connection established in section 2 and add the app in the same repository. Use the actual file key from `adk.json`; don't ask the user to repeat or approve it:

For a monorepo source, first inspect the existing workspace patterns. If they don't match `webviewer-apps/<resolved-adk-app-name>`, add the narrowest entry consistent with that repository before running `adk app add`: use the exact app path for an explicit package list, or `webviewer-apps/*` when the workspace groups package directories by wildcard. For example:

```yaml
packages:
  - "apps/*"
  - "packages/*"
  - "webviewer-apps/*"
```

Preserve the existing root package, package manager, workspace options, catalogs, overrides, and security policy.

```sh
ADK_BIN="$HOME/Library/Application Support/ADK/bin/adk"
cd "<absolute-proofkit-repository-path>"
sed -n '1,260p' adk.json
"$ADK_BIN" doctor --json
"$ADK_BIN" app add "<resolved-adk-app-name>" \
  --file "<file-key>" --keychain --no-commit --non-interactive
sed -n '1,280p' "webviewer-apps/<resolved-adk-app-name>/adk-project-setup-summary.json"
sed -n '1,280p' "webviewer-apps/<resolved-adk-app-name>/AGENTS.md"
git status --short
```

The `--keychain` lookup must use the account recorded by the earlier `adk connect`. If provisioning reports a credential error, compare the target and username with `adk.json`, rerun `adk connect` once for that same exact target if necessary, complete the native prompt, and retry. Don't fall into repeated password prompts or ask for the password in chat.

For a monorepo source, verify that the existing workspace recognizes the generated package. Read its generated package name and ask pnpm to resolve it:

```sh
APP_DIR="webviewer-apps/<resolved-adk-app-name>"
APP_PACKAGE_NAME="$(node -p "require('./$APP_DIR/package.json').name")"
pnpm --filter "$APP_PACKAGE_NAME" exec pwd
```

If pnpm reports that no project matched, correct the workspace entry or any excluding pattern. Run `pnpm install` from the monorepo root, repeat the filter command, and require it to print the generated app directory before continuing.

Resolve failed scaffold, layout, dependency, tooling, generation, or quality phases before migrating source files.

## 7. Migrate the source app into the ADK workspace

Treat `<source-app-dir>` as the source app and `webviewer-apps/<resolved-adk-app-name>` as the destination app. Move or merge user-owned `src/`, `public/`, static assets, tests, and project-specific configuration into the generated app. Preserve ADK-owned bridge, Intent, manifest, and workspace configuration.

Merge any remaining app-scoped instructions from the source app's `AGENTS.md` or `CLAUDE.md` into the generated app's `AGENTS.md`. Keep the ADK-generated app instructions, translate paths and commands to the new app location, remove duplicates already covered by the merged root instructions, and preserve every still-applicable source rule. Prefer the generated app `AGENTS.md` as the package-level source of truth and make its `CLAUDE.md` point to it with `@AGENTS.md` unless the repository has another established import convention. Re-read both files and check for lost rules or circular imports.

Merge the original app's `package.json` into the generated app package:

- keep `@adk/fmdapi`, `adkMetadata`, ADK scripts, and Intent configuration;
- move non-ProofKit runtime and development dependencies needed by the app;
- preserve useful custom scripts under non-conflicting names;
- keep `deploy: "adk deploy"` and `typegen: "adk typegen"`;
- remove an `@proofkit/*` package only after no remaining import requires it; retain and report packages needed by deferred imports.

For a standalone source, use the ADK-generated root package and workspace files as the workspace authority. For a monorepo source, keep the existing root package and workspace files authoritative and merge only the entries ADK needs. Never replace an established monorepo's root configuration with the source app package or ADK defaults.

Select the active ADK app config before merging typegen settings. Use an explicit `--config` path from the app's typegen script when present; otherwise use the app's `adk.config.json`. Stop if it doesn't exist.

Merge the selected ProofKit config's inner `config` value into that active ADK config:

- preserve `path`, `clearOldFiles`, `clientSuffix`, `validator`, `layouts`, and `generateClient`;
- drop `fmMcp` and any FM MCP base URL, connected-file name, or session token settings. ADK typegen reaches the file over Agent Access and doesn't use the FM MCP service; record the removed values in the migration report;
- keep the file binding generated from `adk.json`. ADK derives `fileName` from `adk.json`; don't hand-maintain it. Fix a wrong binding with `adk connect`, not by editing `fileName`;
- set `webviewerScriptName` to `ADK_execute_data_api` only after the FileMaker script catalog confirms that component exists; otherwise mark typegen blocked pending an adapter decision;
- omit ProofKit-only project keys after recording any behavior they represented.

`clearOldFiles` defaults to `false`. When it is `true`, typegen empties only the configured `path/client` and `path/generated` directories; non-regenerated files in those directories, including hand-written clients, can be removed. Preserve the source value intentionally.

Keep the user's Vite behavior and replace only the ProofKit bridge with ADK's `fmBridge()` integration. Use `fmBridge()` with no address options; ProofKit's `fmMcpBaseUrl`, `wsUrl`, and `debug` options don't apply. Pass `fileName` only when FileMaker Pro has more than one file open. App code must never call Agent Access directly. Keep the user's UI instead of the starter UI.

If the app must run in WebDirect, its TanStack Router must use `createMemoryHistory`. ProofKit apps commonly use `createHashHistory()`, and hash or browser history breaks links under WebDirect's `blob:` URL. Follow the installed `adk-webviewer-app` skill: switch to memory history with the initial route in `initialEntries`, and remove code that reads or writes `window.location.hash`.

Run focused typecheck and tests from the generated app. Keep `<source-app-dir>` intact until its behavior has been migrated, intentionally deferred, or proven obsolete. After the complete browser gate passes, remove only source files proven obsolete or superseded. For a standalone source, remove `proofkit-backup/` when it is empty. For a monorepo source, remove the old package only when the migration replaces it completely; otherwise retain it only as an explicitly documented package with a distinct purpose. Preserve repository documentation, Git configuration, unrelated tooling, and user changes.

## 8. Edit application-owned FileMaker scripts in place

Run diagnostics and inspect live operation shapes:

```sh
ADK_BIN="$HOME/Library/Application Support/ADK/bin/adk"
cd "<absolute-proofkit-repository-path>"
"$ADK_BIN" doctor --json
```

```sh
filemaker help script
filemaker help script update
```

Read the script catalog and enumerate ADK components instead of assuming they exist. Classify each app call:

1. **ProofKit add-on script with a verified ADK equivalent:** repoint the app; edit neither installed script.
2. **Application-owned wrapper:** edit that existing script in place for the ADK contract.
3. **Remaining ProofKit add-on script:** leave the add-on installed during migration and report whether anything still calls it. The migration can't proceed to add-on removal while a migrated call site still depends on it.

Maintain a migration table:

| App call site | Script | Action | Contract | Runtime evidence |
|---|---|---|---|---|
| `<file:line>` | `<script>` | repointed/edited/unchanged | ADK/dual/deferred | fresh read, `adk script run` result, and `/__fm/fmfetch` result |

For each application-owned script:

1. Read the script, its `token`, step `uuid` values, callers, side effects, context, and exit paths.
2. Draft the smallest step-level `edits` that implement the ADK or dual contract.
3. Address steps by `uuid`; include `expect` on every edit.
4. Dry-run and require `"errors":0`.
5. Apply, require the closing summary and `"rolledBack":false`.
6. Re-read the script from a fresh process and verify only the intended step ids changed.
7. Run it with `"$ADK_BIN" script run "<script-name>" --file "<file-key>" --parameter '<top-level-json>' --json`, using the same top-level parameter the app sends, and confirm the `Exit Script` result has the shape the caller expects. Read-only scripts can be run now; run write and external-side-effect scripts only with the inventoried safe inputs and cleanup. The call is answered after 60 seconds even when `--timeout` is longer, so treat a timeout as an unknown outcome.
8. Fix failures and repeat within the approved scope; don't create a replacement script or ask for another routine approval.

If a `filemaker` run ends without a summary or times out during apply or commit, treat the outcome as unknown. Read from a fresh process before retrying.

## 9. Verify the complete migration

Install and generate from the in-repository ADK workspace:

```sh
ADK_BIN="$HOME/Library/Application Support/ADK/bin/adk"
cd "<absolute-proofkit-repository-path>"
pnpm install

cd "webviewer-apps/<resolved-adk-app-name>"
"$ADK_BIN" typegen
pnpm lint
pnpm build
pnpm dev
```

`adk typegen` uses Agent Access and doesn't accept FileMaker credential flags. If it appears to hang, a FileMaker Pro dialog may be waiting; ask the user to check FileMaker Pro. Never pass `--reset-overrides` during migration. Don't run `pnpm fix` or another broad auto-fix; report baseline and migration-introduced lint failures separately.

Use the dev server's FileMaker proxy to test every app-called script through the same path the browser uses:

```sh
curl -sS -X POST http://localhost:<port>/__fm/fmfetch \
  -H 'content-type: application/json' \
  -d '{"script":"<script-name>","param":"<top-level-json>"}'
```

Run read-only flows first, then run the write and external-side-effect flows covered by the one approval. Use the inventoried safe inputs and perform the stated cleanup. A script is compatible only when this endpoint returns the exact shape the caller expects.

Re-run the adapter alias search after typegen. Compare typecheck, tests, and build results with the original baseline. Report generated layout clients; when `layouts` is empty, report `tooling wired, app schema not configured yet`.

### Browser completion gate

Use a real browser against the ADK app and exercise every migrated flow. The gate passes only when:

- the app remains loaded after every FileMaker call;
- expected read and write results appear in the UI;
- no development fallback supplies FileMaker data;
- the console has no ProofKit callback warnings, `PK_send_callback` errors, callback timeouts, missing web viewer-name warnings, or `fmBridge` "no FileMaker file to call" errors;
- migrated calls no longer use ProofKit add-on scripts and use verified ADK equivalents;
- application-owned calls use the updated in-place scripts;
- the final production build passes.

Stop the dev server after verification.

## 10. Remove ProofKit deployment data and the add-on

Don't begin this phase merely because the automated checks pass. Summarize the verified flows and ask the user to exercise the migrated app in FileMaker. Continue only after the user confirms that the migrated ADK app works and is ready to replace ProofKit.

Before asking the user to uninstall the ProofKit add-on, inspect FileMaker persistent data for a deployed copy of the ProofKit app:

```sh
filemaker help persistentData
filemaker help persistentData read
filemaker help persistentData delete
```

Run an unscoped `read:persistentData` against the target file so entries from every add-on instance and the empty instance are visible:

```json
{"op":"read:persistentData"}
```

Use the same target and authenticated `filemaker` invocation established during script migration. Identify ProofKit deployment entries from their exact `(instance, key)` pair, the resolved app name, and the stored value. Don't infer ownership from an instance UUID alone, delete by a broad name pattern, or touch unrelated persistent data. If ownership is ambiguous, show the candidate pairs to the user and stop for confirmation.

For every confirmed ProofKit deployment entry, create one explicit delete operation using the exact pair reported by the listing:

```json
{"op":"delete:persistentData","instance":"<exact-instance>","key":"<exact-key>"}
```

Persistent data has no recursive instance deletion. Dry-run the complete delete batch, require `"errors":0`, apply it atomically, require `"rolledBack":false`, and then list persistent data again from a fresh `filemaker` process. Confirm that all identified ProofKit app entries are gone and that unrelated entries are unchanged. If no matching ProofKit deployment data exists, record that result and continue without writing.

After persistent data is clean, tell the user to uninstall the ProofKit add-on from the FileMaker file. The agent must not simulate this UI-only action or delete add-on-owned schema piecemeal. Wait for the user to confirm the uninstall, then perform a final read-only script catalog check: the scripts previously classified as belonging to the ProofKit add-on must be absent, while ADK components and application-owned scripts remain present.

## Completion report

Report:

- repository path and initial/final Git status;
- `adk --version` and `filemaker --version`;
- source package name, suggested and resolved app names, and override;
- ADK file key, target, app binding, and standards pack;
- backup confirmation and the scope covered by the one approval;
- scaffold phase results;
- root and app-level agent instruction files merged, including the canonical file and any retained import convention;
- standalone or monorepo source mode, `<source-app-dir>`, files migrated into the ADK app, and source files removed or deliberately retained;
- for a monorepo, the workspace entry used and evidence that pnpm resolves the generated app package;
- dependency, import, config, Vite, router history, and adapter changes, including removed `fmMcp` settings;
- ProofKit add-on calls repointed to ADK equivalents;
- application-owned scripts edited in place, including contract type and step ids changed;
- ProofKit persistent-data entries found and removed, identified by exact instance and key;
- user confirmation that the ProofKit add-on was uninstalled, plus the final script-catalog verification;
- `adk script run` and `/__fm/fmfetch` evidence for every app-called script;
- typegen, generated clients, typecheck, test, lint, build, and browser results;
- confirmation that browser verification used no development fallbacks or ProofKit callback path;
- any problems found in this guide, and the issue or pull request link if the user chose to report them (see [Feedback on this guide](#feedback-on-this-guide)).

Call the migration complete only when the ADK app builds, every app-called FileMaker script has passed `adk script run` and `/__fm/fmfetch`, every inventoried flow passes in the browser, the user has verified the migrated app in FileMaker, confirmed ProofKit deployment data is absent, the ProofKit add-on has been uninstalled and verified absent, the console is free of ProofKit callback warnings, all applicable original and ADK agent instructions remain reachable without conflicting duplicates, and the source location contains no unexplained duplicate or unmigrated application code. In a monorepo, pnpm must also resolve the generated app as a workspace package.

If a hard blocker remains, report the exact failed operation, evidence, current FileMaker state, and next required human action. Don't describe a partially verified migration as complete.

## Feedback on this guide

The ProofKit maintainers welcome reports when this guide is wrong, unclear, or out of date for the installed ADK release. Examples include a command or flag that no longer exists, a step that contradicts the installed ADK instructions, or a gap you had to work around. Reporting is optional. It never blocks or delays the migration, and you can raise it at any point.

- Open an issue at https://github.com/proofsh/proofkit/issues/new, or open a pull request that edits `apps/docs/public/migrate-to-adk.md` in https://github.com/proofsh/proofkit.
- The repository is public. Ask the user before posting and show them the text first. Leave out credentials, hostnames, FileMaker file and account names, script contents, customer data, and anything else specific to their solution. Describe the problem with the ADK version, the guide section, and generic evidence instead.
- If you have no GitHub access (for example, no `gh` CLI or no signed-in account), or the user declines, skip posting. You can offer the user a short summary they can file themselves. Don't install tools or ask for GitHub credentials just to send feedback.
