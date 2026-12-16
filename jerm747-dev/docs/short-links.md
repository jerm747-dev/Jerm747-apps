# Short links for 747 GP

The game lives at `https://jerm747.dev/sites/747-heavy/games/747gp/`. The rules in
`jerm747-dev/public/.htaccess` add these shortcuts:

| Short link | Goes to |
| --- | --- |
| `gp.jerm747.dev` or `jerm747.dev/gp` | the game's start screen (`index.html`) |
| `.../proving` | `proving-straight.html` |
| `.../race` | `race.html` |
| `.../showroom` | `showroom.html` |
| `.../tracks` | `tracks.html` |
| `.../livery` | `livery-workshop.html` |
| `.../controls` | `controls.html` |
| `.../play` | `play.html` (title / game info) |
| `gp.jerm747.dev/<any file>` | that file inside the game folder |

They are 302 (temporary) redirects while we try them out. Change `R=302` to `R=301` once
they are settled.

## Shipping the rules

The `.htaccess` sits in the root of jerm747.dev, so it ships with **Deploy websites**
(jerm747.dev), not with "Deploy a jerm747.dev site", which only uploads `sites/<site>/`.
Once deployed, the `jerm747.dev/gp/...` paths work right away.

## Setting up gp.jerm747.dev (one time, in GoDaddy cPanel)

1. cPanel > **Domains** > **Create a New Domain**. Domain: `gp.jerm747.dev`.
2. Set the document root to the **same folder as jerm747.dev** (the folder the jerm747.dev FTP account opens, e.g.
   `public_html/jerm747.dev`), so the redirect rules in its `.htaccess` see the request.
3. DNS: if jerm747.dev's DNS is managed in cPanel's Zone Editor, step 1 adds the `gp` record by
   itself. If DNS is at GoDaddy's domain manager (or elsewhere), add a record there:
   type `CNAME`, name `gp`, value `jerm747.dev`, TTL 1 hour (or an `A` record with the same IP as
   jerm747.dev).
4. HTTPS: cPanel > **SSL/TLS Status** > tick `gp.jerm747.dev` > **Run AutoSSL**. Until the
   certificate is issued (minutes to a few hours), browsers will warn on `https://gp.jerm747.dev`.
5. Test: open `https://gp.jerm747.dev` and `https://gp.jerm747.dev/race`.
