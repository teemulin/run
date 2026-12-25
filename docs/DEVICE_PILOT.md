# Private Mac/iPhone acceptance pilot

**Status: pending real devices.** Chromium tests prove interaction and shared progress through a disposable loopback TLS proxy, not real Safari, a real private network, or learning retention. Use one browser app; no native iPhone app, public hosting, or paid service is needed for this pilot. Keep the existing work environment and credentials separate.

## 1. Prepare safely

- Use a personal Mac with the reviewed main commit and green CI, Node version from `.nvmrc`, and locked dependency installs for `frontend/` and `server/`. Keep the Mac running during the phone test. Test with synthetic progress in a disposable, owner-only home/data directory outside the checkout; do not reset or restore real learning data. See [private service setup](SHARED_PROGRESS.md#private-service-api-foundation-not-a-deployment) for build and owner password initialization.
- Configure the already installed Tailscale apps on the Mac and iPhone as trusted personal devices, with access restricted to the owner. Verify both devices can reach the private tailnet. Review the current Tailscale Serve configuration separately before starting; only private HTTPS Serve, no Funnel, unrestricted public bind, router forwarding, or unverified proxy. This checklist does not authorize changing devices or networking automatically.
- Configure the private HTTPS origin to route to the Rún loopback default port 4310 and preserve the expected Host and HTTPS forwarding header. Start Rún with its *exact* private HTTPS origin, as described in the setup guide. Do not copy passwords, tokens or user progress into the repo or chat. Rún has its own owner password in addition to the private network; do not reuse another app's credentials.

## 2. Verify on physical devices

| Check | Expected outcome |
| --- | --- |
| Mac Safari and iPhone Safari on the private HTTPS URL | Login is required; no learning progress before sign-in. No TLS warnings or public access. |
| Owner password and logout | Wrong password fails; correct password works; logout denies access until sign-in. Do not deliberately hammer the login cooldown. |
| Mac lesson, then iPhone | Complete a synthetic practice/checkpoint on Mac. Open or return to iPhone's Rún tab; the updated path appears after refresh or visibility return. |
| iPhone lesson, then Mac | Advance the same synthetic path on iPhone; Mac refreshes correctly. Try iPhone mobile data while Tailscale remains connected, not only home Wi-Fi. |
| Interrupted save | With synthetic data only, disconnect the private network while an answer is being saved and verify the unsaved indicator and paused learning. Restore connectivity, choose explicit retry or discard, and verify state. Never blindly resend an old draft. |
| Concurrent edit | With two browser sessions, try a stale change against a newer revision; the app must reject it and offer an explicit choice without overwriting silently. |
| Export/import and backup | Export a synthetic local snapshot, preview it before explicit import, take a private backup, and test restore only on the disposable data. Stop the service and resolve pending drafts before maintenance; follow [backup and recovery](SHARED_PROGRESS.md#backup-and-recovery). |
| Readability and controls | Portrait/landscape, enlarged system text or Safari zoom, code scrolling without page overflow, touch targets, password keyboard, Tab/Shift-Tab/Enter on Mac, visible focus, correct transfer of focus after feedback or failed save/retry. Verify the back-to-path control and diagnosis/review navigation. |
| Home-screen shortcut (optional) | The same private URL opens in the browser; this is not offline learning or native-app support. |

## 3. Record and stop

Record device/browser versions, whether each check passed, and the precise friction or failure without passwords, private addresses or learner data. Keep notes private and report only anonymized product issues. Stop the disposable service and remove the temporary private Serve route only after checking no other app depends on it. Keep required backups private rather than deleting originals.

This is the device/operations acceptance gate. The [learner pilot](LEARNER_PILOT.md) separately evaluates actual comprehension and retention. Keep free-form execution disabled. Do not move to optional AI coaching until the learner pilot and a separate owner decision support it.
