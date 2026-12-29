# Deploying

The client is a static site on [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/). Cloudflare watches the GitHub repository, builds every push and deploys it. GitHub holds no Cloudflare token.

We use Workers and not Cloudflare Pages because [Cloudflare recommends it for new sites](https://developers.cloudflare.com/pages/). Dashboard names below were checked against Cloudflare's and GitHub's docs on 2026-12-29.

## How it fits together

| File                                                            | What it does                                                |
| --------------------------------------------------------------- | ----------------------------------------------------------- |
| [`wrangler.jsonc`](../wrangler.jsonc)                           | Worker name, output directory, 404 behaviour, `workers.dev` |
| [`apps/client/public/_headers`](../apps/client/public/_headers) | Cross-origin isolation and cache headers                    |
| [`apps/client/public/404.html`](../apps/client/public/404.html) | Sent with status 404 when a file does not exist             |
| [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)       | Tests. It does not deploy.                                  |

Cloudflare does not wait for CI. Requiring CI on `main` (below) is what keeps a failing change out of production.

## Connect the repository

Do this once `wrangler.jsonc` is on `main`. Without it, Cloudflare opens a pull request with its own configuration.

1. Decide what to do about [previews](#who-can-see-previews) first. They are public by default.
2. In the [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages), open **Workers & Pages** and select **Create application**.
3. Select **GitHub**, sign in, and give Cloudflare access to the `kolamba` repository only.
4. Select the repository and enter these settings:

   | Setting           | Value                                                  |
   | ----------------- | ------------------------------------------------------ |
   | Project name      | `kolamba`. It has to match `name` in `wrangler.jsonc`. |
   | Production branch | `main`                                                 |
   | Build command     | `pnpm build`                                           |
   | Deploy command    | `npx wrangler deploy` (the default)                    |
   | Preview command   | `npx wrangler preview` (the default)                   |
   | Root directory    | Leave it empty: the repository root                    |
   | API token         | Let Cloudflare create one. It stays in Cloudflare.     |
   | Build variable    | `NODE_VERSION` = `22`                                  |

5. Select **Save and Deploy**.

There is no framework preset or output directory to enter: the output directory is in `wrangler.jsonc`. Cloudflare installs the dependencies before the build command, with the pnpm version from `packageManager`, so do not set `PNPM_VERSION`.

If the form does not show one of these settings, change it afterwards under **Settings** > **Build**.

### Check the first deployment

Open `https://kolamba.<your-subdomain>.workers.dev/?debug=1`. The overlay should show `crossOriginIsolated true`. To see the headers:

```sh
curl -I https://kolamba.<your-subdomain>.workers.dev/
```

## Previews

Every push to a branch other than `main` builds a preview:

- **Preview URL**, `<branch>-kolamba.<your-subdomain>.workers.dev`: always the latest push to that branch.
- **Deployment URL**, `<id>-kolamba.<your-subdomain>.workers.dev`: one exact deployment.

Cloudflare posts the links as a comment on the pull request. Previews do not affect production, and search engines are told not to index them.

The free plan includes 3,000 build minutes a month, one build at a time, and 100 previews. After that, the preview that has gone longest without a deployment is deleted.

## Who can see previews

Anyone with the link can open a preview, even though the repository is private. Pick one of these.

### Option A: require sign-in, with Cloudflare Access

Cloudflare describes the Zero Trust Free plan as best for teams under 50 users. Its setup asks for payment details, but the Free plan is not charged.

1. In the Cloudflare dashboard, select **Zero Trust**, choose a team name, and select the **Free** plan.
2. Go to **Workers & Pages** and find the **Protect all Workers** card. Select **Enable Access**.
3. Choose **Previews only**.
4. Under **Authentication policy**, choose **Cloudflare account**. Only members of your Cloudflare account can then sign in.
5. Select **Enable Access**, then **Apply Access**.

This covers every Worker in the account, and can be done before the repository is connected, so no preview is ever public. To protect only Kolamba, connect the repository first, then open the Worker and use **Access** > **Protect this Worker behind Access** > **Previews only**.

- Do not use the **Email domain** policy with a public provider. `gmail.com` would let in everyone with a Gmail address.
- To let in testers who are not in your Cloudflare account, edit the Access application in **Zero Trust** and add a policy that lists their email addresses.
- **Previews only** leaves the production site public. Choose **All traffic** to put that behind sign-in too.

### Option B: turn previews off

1. Open the Worker, then **Settings** > **Build** > **Branch control**.
2. Clear **Enable Preview Builds**.

Only `main` is then built. Previews that already exist stay online until you delete them, with `npx wrangler preview delete --name <preview-name>` or in the dashboard. To take all preview URLs offline, also set `preview_urls` to `false` in `wrangler.jsonc` and deploy.

## Require CI on main

Rulesets on a private repository need GitHub Pro, Team or Enterprise. On the Free plan the repository has to be public.

Open the first pull request before you do this, so that CI has run and GitHub can suggest the check names.

1. On GitHub, open the repository's **Settings** > **Rules** > **Rulesets**. The sidebar may show **Rulesets** directly under "Code, planning, and automation".
2. Select **New ruleset** > **New branch ruleset**.
3. **Ruleset name**: `main`. **Enforcement status**: **Active**.
4. Leave the **Bypass list** empty, so that the rules apply to you as well.
5. **Target branches** > **Add a target** > **Include default branch**.
6. Under **Branch protections**, keep **Restrict deletions** and **Block force pushes** selected.
7. Select **Require a pull request before merging**, with **Required approvals** at `0`. You cannot approve your own pull request.
8. Select **Require status checks to pass before merging**. Search for `checks`, select it, and do the same for `e2e`. Choose **GitHub Actions** as the source where GitHub offers it.
9. Optional: **Require branches to be up to date before merging** tests each change against the latest `main`, but you have to update and re-run open pull requests more often.
10. Select **Create**.

From then on, changes reach `main` only through a pull request with both jobs green. Direct pushes are rejected.

The names `checks` and `e2e` are the job names in `ci.yml`. If you rename a job, update the ruleset too, or pull requests will wait forever for a check that no longer runs.

## Known limitation: cached 404s during a deployment

A deployment takes a few seconds to reach every Cloudflare location. In that window, a visitor can get the new page from one location and a 404 for its script from another ([version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)). The `/assets/*` rule in `_headers` applies to 404s too, so the browser may keep that 404 for up to a year. The visitor then has to do a hard reload (Ctrl+Shift+R).

`_headers` cannot match on the status code. The fix would be a small Worker script that answers missing files with `Cache-Control: no-store`.

## Try it locally

Wrangler needs Node.js 22.19 or newer. This serves the production build with the real headers and 404 page:

```sh
pnpm build
pnpm exec wrangler dev
```

`pnpm dev` and `pnpm --filter @kolamba/client exec vite preview` do not read `_headers`. They get the cross-origin isolation headers from `vite.config.ts`, so change both files together.
