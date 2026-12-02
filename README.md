# Kusanagi 草薙

A personal AI-agent harness. The engine is the upstream
[hermes-agent](https://github.com/NousResearch/hermes-agent) (MIT); this
repository is the product layer on top of it — the same arrangement
koboldcpp uses on top of llama.cpp. The name and much of the fork's UI
vocabulary come from *Ghost in the Shell*: the harness is the shell, the
agent inside it is the ghost.

## How this repo works

- **Upstream is an update source, nothing else.** `origin` tracks
  NousResearch/hermes-agent; the product identity here does not.
- **The maintenance branch is `fork`.** Upstream is rebased onto it; fork
  edits are never rewritten by upstream churn.
- **Every fork change is marked** in code with
  `LAURI-PATCH(<TAG>): <what/why> + rebase rule`. Tags so far:
  `BILLING-REMOVAL`, `NO-NOUS-PROMO`, `NO-PRICING`, `FORK-CDP`, `FORK-README`.
  A grep for `LAURI-PATCH` is the complete ledger of local deltas.

## What this fork changes

- **No billing or account surfaces.** Pricing toggles, plan/sign-in rails,
  and account sections are removed — this runs local models, where
  per-million-token pricing has no meaning.
- **No managed-service promotions.** Portal banners, free-tier notices and
  sign-in prompts are stripped from navigation, settings and the status
  menu.
- **Cost-neutral cache wording.** Prompt-cache indicators describe reuse and
  latency, not money.
- **Fork maintenance hook.** Packaged builds open a loopback CDP port when
  `HERMES_DESKTOP_CDP_PORT` is set, so the built app stays inspectable.
- **No cloud defaults in the UI copy.** Nothing assumes a subscription, a
  hosted browser, or a sign-in wall.

## Building

```bash
pnpm install --frozen-lockfile     # repo root; requires pnpm 12
cd apps/desktop
npx tsc --noEmit                   # type check
npx vitest run                     # unit tests
```

Packaged builds run through electron-builder; the brand pass
(`productName`, `appId`, icon) is applied at build time, not by patching
engine strings.

## Updating

```bash
git fetch origin
git rebase origin/main             # onto the fork branch, resolving LAURI-PATCH hunks
```

The `hermes update` custodian keeps a snapshot of the working tree before
resetting; after any update, confirm the LAURI-PATCH ledger is intact
(`grep -rc LAURI-PATCH apps/desktop/src` should not decrease).

## License

MIT — engine copyright belongs to the upstream authors; fork changes carry
the same license. See [LICENSE](LICENSE).

<!-- LAURI-PATCH(FORK-README): upstream README replaced with the fork's own.
     On rebase: keep ours (README.md = ours); upstream README changes do not
     apply to this product. -->
