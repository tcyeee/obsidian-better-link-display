# Better Link Display

Turn URLs in your Obsidian reading list into page titles with site icons. Find the right article without reopening every tab.

把待读清单里的网址换成网页标题和网站图标，一眼找到想读的文章。[简体中文](./README.zh-CN.md)

![Illustration of the same link before and after Format. The pasted URL https://obsidian.md/clipper becomes the Obsidian icon and the title Obsidian Web Clipper, still pointing to the original URL.](./public/format-en.png)

**Create a bookmark grid**

![Insert a bookmark view, add sites and adjust the grid layout](./public/1.gif)

**Format existing links**

![Hover over links in a paragraph and a table and choose Format to show their icons and titles](./public/2.gif)

[Install from Obsidian Community](https://community.obsidian.md/plugins/better-link-display)

## Set up once

You'll need **Obsidian 1.13.0 or later** on desktop or mobile and a **free Bookmarkify token** for online title and icon lookups.

1. In **Settings → Community plugins → Browse**, search for **Better Link Display**. Select **Install**, then **Enable**.
2. Sign in to [Bookmarkify](https://bookmarkify.viii.me). If it’s unavailable, use the [temporary site](https://bookmarkify.tcyeee.top). In your account settings, open **AccessToken** and choose **Generate Token**. Copy it now. The full token appears only once.
3. In Obsidian, paste it into **Settings → Better Link Display → Access token**. Click **Test** and look for **Success**.

## Try one public link

Bookmarkify receives the full URL. Avoid private or signed links.

Paste `https://obsidian.md/clipper` into a note in Live Preview. Hover over the URL and choose **Format**. On mobile or with a keyboard, put the cursor in the URL and run **Format link under cursor** from the command palette.

Move to another line to see the site icon and **Obsidian Web Clipper**. The title opens the original page. A missing icon falls back to the site's initial.

- **Custom name** lets you write your own label without a lookup. **Reformat** fetches the page title again and replaces the current label.
- **Reset** removes the icon and keeps `[Title](url)`. Use Undo right after formatting to get your original text back.

## Keep favorite sites together

In Live Preview, right-click a blank line and choose **Insert bookmark view**. Click **+**, enter a domain or URL, then click **Add**. Drag bookmarks to reorder them. Use the grid settings to adjust icon size, spacing and colors.

[See bookmarks in a grid, a paragraph and a table](./public/0.png)

## What leaves your vault?

Pasting a link in ordinary text leaves it alone. **Format**, **Reformat** and the cursor command trigger lookups. A grid **automatically looks up missing names or icons** when displayed. **Update bookmark** also triggers a lookup.

Each lookup sends the **full URL**, including query parameters, and your read-only token to Bookmarkify. The rest of the note stays out of the request. Bookmarkify fetches the page and [logs successful lookups against your account](./API.md). The plugin may download an icon separately over HTTPS. **Test** uses `https://example.com`.

The plugin tries `bookmarkify.viii.me` first. If the host is unreachable, takes more than 4 seconds to respond or returns a server error, the plugin retries the same URL and token at `bookmarkify.tcyeee.top`. When the temporary site responds, the plugin prefers it for 10 minutes, then tries the primary site on the next lookup. If the temporary site goes offline sooner, the plugin tries the primary site immediately.

The token can't read or change your Bookmarkify bookmarks. Keep the plugin's `data.json` private because it contains the token.

## What if I disable the plugin?

**Inline bookmarks** remain ordinary Markdown links. The title stays readable and clickable. The embedded PNG makes lines long in Source mode. Other Markdown readers may resize or hide the icon.

**Grids** appear as `link-grid` code blocks. You can still read the URLs.

Grid names and icons are cached in your vault. Keep the default **Cache location** or use a dedicated folder because **Clear cache** deletes that entire folder.

## Tips

- **No Format menu?** Edit the note outside code, frontmatter and image embeds. For a URL containing square or curly brackets, use `<https://example.com/a[1]>` or a Markdown link. If a lookup fails, your original link stays in place.
- **Appearance** lets you preview **Background** and **Border**. Both are off by default and only affect display.
- **Language** follows Obsidian initially. After switching between English and Chinese, restart Obsidian to update the command name.

[MIT License](./LICENSE) · Copyright © 2026 tcyeee
