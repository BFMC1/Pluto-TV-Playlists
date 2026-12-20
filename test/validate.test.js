const test = require('node:test');
const assert = require('node:assert/strict');
const { checkSession, validate } = require('../lib/validate');

const token = (country, exp) => 'test.' + Buffer.from(JSON.stringify({
	country, activeRegion: country, exp
})).toString('base64url') + '.test';

test('reject expired or non-US sessions', () => {
	assert.throws(() => checkSession(token('ES', 7200), 0), /US session/);
	assert.throws(() => checkSession(token('US', 10), 11000), /expires/);
});

test('validate playlist and guide together', () => {
	const list = '#EXTM3U\n#EXTINF:-1 tvg-id="abc" tvg-logo="logo" tvg-chno="1" group-title="News", News\n' +
		'https://example.pluto.tv/channel/abc/master.m3u8?jwt=' + token('US', 7200);
	const guide = '<tv><channel id="abc"/><programme channel="abc" start="19700101000000 +0000" stop="19700101010000 +0000"/></tv>';
	assert.equal(validate(list, guide, 0).channels, 1);
	assert.throws(() => validate(list, guide.replace('channel="abc"', 'channel="xyz"'), 0), /Unknown channel/);
	assert.throws(() => validate(list.replace('tvg-id', 'bad'), guide, 0), /EXTINF/);
});
