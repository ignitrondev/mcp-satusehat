# AI code review (opt-in MVP)

A signed-in developer can paste a small unified Git diff into `/dashboard/review/`.
This is a **read-only, single-pass AI reviewer**, not a full repository index or
Graphify replacement. The local context consists of changed files, added line
locations, import hints, and matched SATUSEHAT resource descriptions. It never
clones a repository, executes code, calls live SATUSEHAT APIs, modifies files,
or grants GitHub repository permissions. Findings outside supplied changed
line locations are rejected; the review is not a clinical or conformance guarantee.

## Activation (not part of this PR)

Do not enable production until the operator has reviewed provider terms,
billing and the privacy notice. Existing deployments remain disabled by default;
the feature does not call any inference provider unless all three settings are
present. Use a separate test Worker or preview first.

1. Create a **dedicated** D1 database, not a hospital database. Apply
   `worker/migrations/0001_review_usage.sql` to initialize the quota table.
2. After approval, configure these bindings in the project's Wrangler config
   (use the actual D1 ID, not a placeholder):

   ```toml
   [ai]
   binding = "REVIEW_AI"

   [[d1_databases]]
   binding = "REVIEW_DB"
   database_name = "satusehat-review-usage"
   database_id = "<approved dedicated database UUID>"
   migrations_dir = "migrations"

   [vars]
   REVIEW_ENABLED = "true"
   ```

3. Ensure existing dashboard secrets and asset settings remain intact. Do not put
   credentials, PHI or hospital configuration in this database or in repository
   variables. Run a synthetic-only smoke test, then enable for the intended users.
   To disable inference immediately, set REVIEW_ENABLED to anything other than
   "true" or remove the review AI binding.

## Usage and privacy

- Daily quota is **3 accepted attempts per GitHub account, 30 accepted attempts
  total**, resetting at 00:00 UTC. A single atomic SQL statement reserves quota
  before inference. Failed inference consumes the reservation; no automatic retry.
- Model is `@cf/meta/llama-3.1-8b-instruct-fp8-fast`, with 1,024 maximum output
  tokens, up to 12 KB, 12 changed files, 180 added lines per request. No user-selected
  model, external tools, or agent loops. This limits this feature's requests;
  **not** a provider/account-wide hard billing cap. Cloudflare advertises a shared
  10,000 neuron/day free allocation. Paid accounts can be billed beyond it,
  including other Workers, so verify account plan, model availability and usage
  before enabling. See [pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).
- Diff and result are not persisted by this application. D1 stores only UTC date,
  pseudonymous HMAC-based GitHub account key and attempt count; apply an approved
  retention policy (for example delete rows older than 7 days periodically). Do not
  enable body logging or AI Gateway logging. Inference sends the supplied redacted
  diff and catalog context to Cloudflare; see [provider data usage](https://developers.cloudflare.com/workers-ai/platform/data-usage/).
- Users must explicitly confirm authorization to disclose their diff and absence
  of patient data or secrets. Pattern checks only reject obvious possible secrets
  and identifiers; they cannot reliably detect sensitive content. Do not submit
  actual medical records, customer data, credentials or unauthorized source code.
- Local tests mock inference (no GPU call) and exercise quota SQL against SQLite.
  Production D1/AI configuration and model quality need a synthetic smoke test.
