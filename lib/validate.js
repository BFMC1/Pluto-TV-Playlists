const assert = require('node:assert/strict');
const fs = require('node:fs');
const { xml2js } = require('xml-js');

function checkSession(token, now = Date.now()) {
	const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
	assert(claims.country === 'US' && claims.activeRegion === 'US', 'Expected a US session');
	assert(Number.isFinite(claims.exp) && claims.exp * 1000 > now + 3600000, 'Session expires within an hour');
}

function timestamp(value) {
	assert(/^\d{14} \+0000$/.test(value), 'Expected XMLTV UTC time');
	const iso = value.replace(/^(.{4})(..)(..)(..)(..)(..) .*/, '$1-$2-$3T$4:$5:$6Z');
	const ms = Date.parse(iso);
	assert(Number.isFinite(ms) && new Date(ms).toISOString().startsWith(iso.slice(0, 19)), 'Invalid timestamp');
	return ms;
}

function validate(m3u, xml, now = Date.now()) {
	const lines = m3u.split(/\r?\n/).filter(line => line && !line.startsWith('#EXTVLCOPT:'));
	assert(/^#EXTM3U(?: |$)/.test(lines.shift()), 'Missing M3U header');
	const ids = new Set();
	const sessions = new Set();
	for (let i = 0; i < lines.length; i += 2) {
		const match = /^#EXTINF:-1 tvg-id="([^"]+)" tvg-logo="[^"]+" tvg-chno="[^"]+" group-title="[^"]+",\s*\S/.exec(lines[i]);
		assert(match, 'Invalid EXTINF at entry ' + (i / 2 + 1));
		const id = match[1];
		assert(!ids.has(id), 'Duplicate playlist channel ' + id);
		ids.add(id);
		const stream = lines[i + 1]?.split('|')[0];
		assert(URL.canParse(stream), 'Invalid stream URL for ' + id);
		const url = new URL(stream);
		assert(url.protocol === 'https:' && url.hostname.endsWith('.pluto.tv') &&
			url.pathname.includes('/channel/' + id.replace(/-us$/, '') + '/'), 'Unexpected stream for ' + id);
		sessions.add(url.searchParams.get('jwt'));
	}
	assert(ids.size, 'Empty playlist');
	for (const token of sessions) checkSession(token, now);

	const { tv } = xml2js(xml, { compact: true, alwaysArray: ['channel', 'programme'] });
	const channels = new Set(tv.channel.map(c => c._attributes.id));
	assert(channels.size === tv.channel.length, 'Duplicate XML channel');
	assert.deepEqual(channels, ids, 'Playlist and XML channel IDs differ');
	const seen = new Set();
	const covered = new Set();
	for (const { _attributes: { channel, start, stop } } of tv.programme) {
		assert(ids.has(channel), 'Unknown channel ' + channel);
		assert(timestamp(start) < timestamp(stop), 'Invalid programme interval');
		const key = channel + '|' + start;
		assert(!seen.has(key), 'Duplicate programme ' + key);
		seen.add(key);
		if (timestamp(stop) > now) covered.add(channel);
	}
	assert.deepEqual(covered, ids, 'Missing current or future guide coverage');
	return { channels: ids.size, programmes: seen.size };
}

module.exports = { validate, checkSession };
if (require.main === module) {
	const read = ext => fs.readFileSync('./output/plutotv_us.' + ext, 'utf8');
	console.log(validate(read('m3u8'), read('xml')));
}
