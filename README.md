# Pluto TV US

[![Auto Pluto Update](https://github.com/BFMC1/Pluto-TV-Playlists/actions/workflows/auto.yml/badge.svg)](https://github.com/BFMC1/Pluto-TV-Playlists/actions/workflows/auto.yml)

Use these two URLs in your IPTV player.

- [US playlist](https://raw.githubusercontent.com/BFMC1/Pluto-TV-Playlists/main/output/plutotv_us.m3u8)
- [US XMLTV guide](https://raw.githubusercontent.com/BFMC1/Pluto-TV-Playlists/main/output/plutotv_us.xml)

Refresh both URLs hourly. Downloaded copies can expire. Availability depends on location.
The workflow requests an update at minute 17 of every hour UTC. GitHub can delay scheduled runs.
Use **Actions → Auto Pluto Update → Run workflow** on main for a manual refresh.

## Local generation

Use Node.js 24 and run these commands from the repository root.

```sh
npm ci
npm test
npm run generate
npm run validate
```

The US configuration writes to output/. The generator checks the US session, channel IDs,
stream links and programme times before writing. An expired session or mismatched guide
fails the run. If main changes during a run, a rejected push preserves the newer commit.
Rerun the workflow from the latest main.

Generated URLs contain temporary session tokens which may include IP and location data.
Review this exposure before publishing. Use your own clientID in config.json for a separate installation.

Based on [4v3ngR/pluto_tv_scraper](https://github.com/4v3ngR/pluto_tv_scraper).
See [LICENSE](LICENSE).
