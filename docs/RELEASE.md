# Website release

## Automatic patch releases

The private START Berlin Website Patches app (6247611) is installed only on website-v2. Its installation has Contents and Pull requests write access. Only the two admin review rulesets allow this integration to merge a PR without a human review. Keep the four technical protections on both branches, with no exceptions. The app does not have workflow or repository administration rights.

The Website patch merges workflow runs from protected main after successful PR checks and production deployment, or on manual dispatch. The patch-merge environment allows only the main branch and stores PATCH_APP_PRIVATE_KEY. Set the repository variable PATCH_MERGES_ENABLED to true to activate, or false to pause new automatic operations. Cancel any already running patch job when pausing urgently. No personal token or external runner is required.

- Start with a verified Dependabot commit directly based on current main. Allow up to three existing exact npm pins moving forward within the same major and minor, with only package.json and a small pnpm lockfile diff. Mixed groups, workflow updates and new dependencies require review.
- Generate the npm lock in an isolated temporary directory with scripts disabled. Accept only the same package entries and verify tarballs and integrity against pnpm. The app adds that lock change to the PR, then waits for fresh CI and both audits. PR checks must pass on the exact candidate. A draft, a change request or a manual label puts automation on hold.
- Wait for a successful production deployment and identical main and production trees before the next patch. Merge by expected head SHA and preserve both parents. After staging, the app opens the patch release PR so its checks can start immediately. Before merging and again in the production guard, reconstruct the patch provenance from both parents and the previous production tree. Require the exact staged source. A mixed release stays manual.

For key rotation generate a new app key, replace the environment secret, verify the workflow and revoke the old key. Keep private keys out of repository files and logs. If a candidate is held, inspect Website patch merges and the checks on the PR. Resolve the cause and dispatch the workflow from main. The usual admin release procedure applies to all other changes.

## Selected hosting

Use the new `website-v2` project in the START Berlin Vercel team, project ID `prj_kamZS2JZZFZNqzw34uJU3xbbEPkO`. The current live `start-berlin.com` project remains the legacy site's host until the approved cutover. Never copy its project.json into V2.

GitHub Actions uploads the checked-out source through the Vercel CLI. The Vercel project has no Git repository connection and the shared START account must not receive a personal GitHub sign-in connection. The deployment guard rejects a restored Vercel Git connection. GitHub organisation membership for PRs/code review remains independent of Vercel authentication.

The repository is public by Jannik's instruction on 10 October 2026. This permits GitHub Free branch rules and environment policies. Separate technical rulesets cover `main` and `production`, with no bypass actors: every change requires a PR, resolved discussions and Required checks from GitHub Actions. Main must also be up to date. Review-only rulesets require one admin code-owner review for ordinary contributors. As explicitly requested by Jannik, repository admins can authorize any PR through intentional merge, including their own. Their bypass applies only to the review-only ruleset and only on PR merges; CI remains mandatory. A separate Approve review cannot be submitted by the PR author.

Vercel supports collaboration on public repositories under Hobby. This does not add shared dashboard team seats; the contributors work through GitHub PRs and deployment previews. See the [collaboration rules](https://vercel.com/docs/deployments/troubleshoot-project-collaboration) and [Hobby plan comparison](https://vercel.com/docs/plans/hobby).

Production has only a `production` deployment branch policy and no required environment reviewer. For ordinary changes the release PR is the single human production approval. Staging and PR-preview environments accept workflow runs from `main` only. Tokens default to read access. GitHub's combined create/approve setting permits the release bot to open PRs; a bot vote does not satisfy the human admin CODEOWNERS rule or the production review guard.

## Flow

```mermaid
flowchart TD
  feature[Feature branch] --> pr[PR to main]
  pr --> checks[Required checks and one admin review]
  checks --> main[Merge to main]
  main --> staging[Build and test staging]
  staging --> alias[Assign staging.start-berlin.com]
  alias --> release[Release PR from main to production]
  release --> approve[One admin approval and required checks]
  approve --> production[Merge to production]
  production --> candidate[Build production without domains]
  candidate --> smoke[Check exact source and Jobboard reads]
  smoke --> promote[Promote that tested build]
```

Git-triggered Vercel deployments are disabled in vercel.json. GitHub Actions owns deployment ordering. Vercel production domain auto-assignment is disabled too. CI uses remote source builds so build-time Vercel system variables are available. It never promotes a Preview build as if it were the tested production artifact: promotion of a staged Production deployment keeps that build, whereas promoting Preview causes a rebuild.

The build embeds the Git commit and source-tree identities in `/api/health`, with no-store caching. It also reports the actual Node major. Hosted smoke and the isolated packaged function require that major to match the CI runtime; the package targets the same major in its Vercel function configuration. All workflow runners read Node from `package.json`, whose engine is `22.x`, matching the Vercel project. An open-ended minimum may override the project with a newer, untested major. [Vercel version selection](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) explains this precedence. Health is application liveness only. Smoke checks separately read the built pages and verify the legal redirects. Staging and Production both require a successful Jobs read. An isolated PR Preview can show the controlled unavailable state. None of these checks submits a real employer form, registers an applicant or proves email delivery. The Production guard accepts a current admin review or a verified human admin as the release-PR merger, while still enforcing the exact staged source and branch controls.

CI plans verification from the changed files and test imports. It discovers new test files and package.json check/test scripts automatically. The built-server smoke pass discovers current Astro pages from src/pages, so a newly implemented page joins route verification without a fixed URL list. Parameterised pages need their domain fixtures and behaviour tests. Documentation-only changes skip website builds; dependency changes and releases run the complete suite. The final Required checks status always reports whether the selected plan succeeded.

The Vercel build also starts the packaged Node function from an isolated temporary directory and verifies its embedded health identity, without access to checkout dependencies. This catches runtime imports that a build alone misses. Each adapter update must pass the same check. Version 11.0.13 previously failed isolated startup. [Astro bundler issue](https://github.com/withastro/astro/issues/18328)

HTTP smoke uses the full deployment URL. The workflow omits `--non-interactive` on `vercel curl` because CLI 63.1.2 forwards that option to native curl.

## Activation

After assigning a stable public alias, health may briefly come from its previous deployment. Guest verification makes at most eight health reads, two seconds apart, and still requires the exact expected commit/tree. Immutable deployment URLs fail a source mismatch immediately. Invalid health, cached responses and transport/authentication failures are never accepted by this waiting window.

The workflows start disabled. Keep `DEPLOYMENTS_ENABLED=false` and `PRODUCTION_RELEASE_ENABLED=false` until the following configuration is verified. A true flag alone cannot bypass the GitHub or Vercel configuration guards.

1. Merge the pipeline PR after Required checks and one admin review. Keep the bootstrap `production` branch at its existing source until the first release PR. `staging` is a reserved branch name, not another development branch.
   Deploy staging's manual `verify_only` mode checks the complete current source and actual GitHub controls without a deployment. It can run while deployment activation is off, and cannot count as successful staging.
2. Keep Vercel's Git connection absent. Actions uploads source to the reviewed project using explicit project/team IDs and the project-scoped START Website CI token. Do not add `--scope`: CLI scope resolution queries a user profile that project tokens cannot access. Alias assignment and Production promotion use the Vercel API with explicit team/project/deployment IDs and verify the ready deployment's project, commit and environment before publishing. GitHub's `production` branch controls releases; CLI deployment metadata records that branch. Keep automatic production domain assignment off and use Node.js 22. The pinned install/build commands in vercel.json select pnpm 11.25.0 explicitly because a bare override may use an older pnpm.
3. Associate `staging.start-berlin.com` with Preview and the reserved `staging` branch. CI deploys with Git metadata `main` and assigns the alias only after smoke checks. This prevents a build from updating the stable staging domain early. PR previews use their actual feature branch and never assign the staging domain.
   Keep Vercel Authentication at Standard Protection, with exactly the fixed staging domain as a Deployment Protection Exception. Jannik selected this public staging/private individual-Preview policy. Stable staging and the final public Production domain are checked without automation credentials, so an authenticated success cannot hide a guest login requirement.
   Vercel classifies the first deployment of a new project as Production even when Preview is requested ([documented initial-deployment behaviour](https://vercel.com/docs/domains/working-with-domains/deploying-and-redirecting)). The Preview-result guard rejects that initialization before assigning staging. Keep live domains on the legacy project and custom-domain auto-assignment disabled, retain the initialization, then rerun the same reviewed main source. The next deployment must actually be Preview and pass smoke checks. The initializer uses the preview noindex header and is not an accepted Production release.
4. Set repository variables `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` to the verified new project. An admin configures `VERCEL_TOKEN` directly in each deployment environment. Do not put a token in PR CI, repository source or a --token command argument. Automated HTTP checks use `vercel curl` with that existing Vercel authentication, so protection remains enabled without manually copying a second bypass secret. Direct-HTTP operational checks can optionally use an existing `VERCEL_AUTOMATION_BYPASS_SECRET`.
   Disable automatic system environment exposure in the V2 project. Vercel requires one automation bypass to be designated as its system environment variable; leaving automatic exposure on would give it to PR application code. The deployment guard rejects that setting, and health/smoke verify that neither the CI token nor the automation bypass exists in application runtime. Application origins/indexing and build commit/tree are set explicitly; public preview configuration remains separate from deployment credentials.
5. Configure Preview with public Config values only, with no service credentials on any branch. Removing a Git connection can affect branch-specific configuration, so this pipeline does not rely on branch-specific secret isolation. New public Config names require no guard edit. Set `PUBLIC_SITE_URL` to `https://staging.start-berlin.com` for Preview; Production uses `https://www.start-berlin.com`. Keep PR preview metrics disabled. Production read/submit keys must be distinct and scoped; the public website gets no database connection. Test integrations on the prepared Production candidate before assigning live domains. The protected GitHub `staging` environment supplies the `COCKPIT_API_URL` variable and dedicated read and submit secrets. To count Jobs requests, supply a separate `JOBBOARD_METRICS_API_KEY` secret matching Cockpit staging. The workflow derives the expected measurement state from that key and checks it on the deployed website. Omit the key for a deployment without measurement. Only the staging deployment step receives them. The CLI imports them from its process environment as runtime overrides for that individual deployment. The staging origin is `https://staging.cockpit.start-berlin.com/api/jobboard/v1`. The candidate and the stable domain must read the board successfully. Other PR previews keep the controlled Jobs unavailable state.
   Before an approved production release, configure the production-only Cockpit read and submit credentials in Vercel. Add a separate matching `JOBBOARD_METRICS_API_KEY` to enable request counts. The production deploy step pins the Cockpit API to `https://cockpit.start-berlin.com/api/jobboard/v1`. A missing metrics key leaves measurement disabled. A malformed or reused key fails the candidate check. `/api/health` and `/privacy-policy#jobboard-privacy` reflect the runtime state. Verify receipt by comparing a qualifying navigation with the matching Cockpit daily bucket. To disable collection, remove the metrics key from the intended environment before its next approved deployment. PR previews receive no service credentials.
6. Enable `DEPLOYMENTS_ENABLED` and run Deploy staging on `main`. Both push-triggered and manually started staging runs count only when their deployment job completes successfully, including stable-domain verification. Verify the deployment URL and stable domain against the exact source commit/tree, with noindex headers. Leave `PRODUCTION_RELEASE_ENABLED=false` until relaunch acceptance and the domain cutover are approved.

Individual PR previews follow successful CI automatically once deployments are enabled and the first main staging deployment has succeeded. This establishes the project with reviewed source before any PR build. A contributor with Write access can request a fresh preview through Deploy PR preview on main, specifying the PR number. The guard checks current contributor permission, an open same-repository PR and successful CI for that exact head. The preview source executes on Vercel, outside the credential-bearing GitHub runner. The CLI and deployment configuration come from reviewed main. Production approval still belongs to exactly one admin in the release PR.

The pinned CLI runs explicitly in JSON/non-interactive mode. Parse its ready deployment object before using the URL, and reject incomplete responses or the wrong environment. In particular, a Production deployment must never count as a PR Preview. Always pass the reviewed project ID explicitly, including when the PR contains a local Vercel configuration file.

The newsletter uses the START Berlin Resend account and the existing Newsletter Subscribers segment used by Cockpit. Store a dedicated `NEWSLETTER_RESEND_API_KEY` and a separate random 32-byte hex `NEWSLETTER_CONFIRMATION_SECRET` in each protected GitHub environment, `staging` and `production`. Resend requires Full access for contact updates. The deployment steps pass these secrets to the selected deployment at runtime. The pair can be omitted to disable submissions. PR previews have no newsletter secrets. Health reports whether the pair is configured. For acceptance, send a confirmation to a Resend test address, confirm it and verify membership in Newsletter Subscribers before removing the test contact.

The release bot opens its PR after successful staging. GitHub may require a human to approve workflow execution on a bot-created PR. Use the Approve workflows to run banner and wait for Required checks; do not count a skipped or approval-pending run as successful CI.

## Relaunch and domains

Complete the remaining product acceptance in the parent working plan before enabling production, including the Newsletter and Cockpit Jobboard backend, the current Join content and remaining linked routes. Review the applicable processor terms and the settings for the embedded Luma calendar, Tally form tracking and Resend email tracking against the privacy policy.

Verify phones and tablets plus desktop layouts, member filters and selected external application/contact destinations. Exercise submissions and delivery through the intended hosts with agreed test records; document real results separately from GET-only smoke checks.

For the first cutover, record the legacy project's current production deployment and domain associations. Merge the single-admin-approved release PR while `PRODUCTION_RELEASE_ENABLED=false`, then run Deploy production on `production` with mode `prepare`. This runs the full checks and approval guard, creates a Production build with no domain assignment, and tests its exact source and Jobboard read. Its summary records the tested URL, commit and tree. A Preview build is not a substitute.

Complete acceptance on that candidate. During the approved cutover window, promote that exact tested Production build in the new project while its only production domain is the generated Vercel domain. Then reassign `www.start-berlin.com` and `start-berlin.com` to V2, with the apex redirecting to www. Verify both domains, HTTPS and legacy redirects against the candidate before enabling `PRODUCTION_RELEASE_ENABLED`. Preserve email-related DNS records and use the actual DNS requirements Vercel returns. Keep the legacy project and deployment as the recovery target. Subsequent releases use `publish`; its guard requires the verified www domain to belong to V2 before publication. The release PR remains the only human admin approval; preparing a candidate adds no second approval gate.

If V2 fails after the first domain move, reassign both domains to the recorded legacy project/deployment. Once V2 has established releases, use `vercel rollback` to a known V2 Production deployment instead. Code rollback does not reverse backend migrations or restore external submissions. After a rollback, Vercel may stop automatic assignment until a later explicit promotion; this pipeline always promotes explicitly.

## Sources

- [Authenticated HTTP checks without manual bypass-secret management](https://vercel.com/docs/cli/curl)
- [Vercel deploy and skip-domain](https://vercel.com/docs/cli/deploy)
- [Production promotion and Preview rebuilds](https://vercel.com/docs/deployments/promoting-a-deployment)
- [Branch-specific domains](https://vercel.com/docs/domains/working-with-domains/assign-domain-to-a-git-branch)
- [Vercel package-manager overrides](https://vercel.com/docs/package-managers)
- [Official Astro Vercel adapter](https://docs.astro.build/en/guides/integrations-guide/vercel/)
- [GitHub rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)
- [GitHub environment policies](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)
- [Workflow execution for bot-created PRs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)
