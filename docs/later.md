# Later

Known work we have put off on purpose, grouped by when it has to be done. Remove an item in the pull request that finishes it.

## Before public alpha

### Stop browsers caching 404s for missing assets

**Problem.** `_headers` lets browsers keep everything in `/assets/` for a year, and the rule applies to 404s too. A deployment takes a few seconds to reach every Cloudflare location. In that window a visitor can get the new page from one location and a 404 for its script from another. The browser may keep that 404 for up to a year, so the game stays broken for that visitor until they do a hard reload (Ctrl+Shift+R).

**Why it can wait.** It needs someone to load the game in the seconds after a deployment, and we have no public players yet.

**Fix.** `_headers` cannot match on the status code, so add a small Worker script that marks 404s as not cacheable:

```js
export default {
  async fetch(request, env) {
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404) return asset;
    const response = new Response(asset.body, asset);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  },
};
```

In `wrangler.jsonc`, point `main` at the script and add `"binding": "ASSETS"` to `assets`. Cloudflare serves files that exist without running the script, so only requests for missing files count towards the Workers request limit.

We tried this with `wrangler dev` on 2026-12-29: a missing script returned 404 with `no-store`, and existing files kept their headers. It has not been tried on Cloudflare itself.

**Done when** `curl -I https://kolamba.<your-subdomain>.workers.dev/assets/missing.js` shows `404` and `Cache-Control: no-store`, and a real file in `/assets/` still shows `immutable`. Then also remove "Known limitation" from [deploy.md](deploy.md).
