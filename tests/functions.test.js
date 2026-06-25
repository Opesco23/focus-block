import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  const sec = Math.floor(s % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
}

function normalizeInput(input) {
  input = input.trim();
  if (!input) return '';
  try {
    const url = new URL(input.includes('://') ? input : 'https://' + input);
    return url.hostname.replace(/^www\./, '');
  } catch (e) {
    return input.replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '');
  }
}

function buildDNRRulesForList(list) {
  const DNR_BASE_ID = 1000;
  const rules = [];
  (list || []).forEach((entry, i) => {
    if (!entry) return;
    const host = String(entry)
      .trim()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    if (!host) return;
    const id = DNR_BASE_ID + i;
    rules.push({
      id,
      priority: 1,
      action: { type: 'block' },
      condition: { urlFilter: `||${host}^`, resourceTypes: ['main_frame'] },
    });
  });
  return rules;
}

describe('formatTime', () => {
  it('formats zero seconds', () => {
    assert.equal(formatTime(0), '00:00');
  });

  it('formats seconds only', () => {
    assert.equal(formatTime(45), '00:45');
  });

  it('formats minutes and seconds', () => {
    assert.equal(formatTime(1500), '25:00');
  });

  it('handles hours as extra minutes', () => {
    assert.equal(formatTime(3661), '61:01');
  });

  it('rounds down fractional seconds', () => {
    assert.equal(formatTime(90.7), '01:30');
  });
});

describe('normalizeInput', () => {
  it('strips https protocol', () => {
    assert.equal(normalizeInput('https://example.com'), 'example.com');
  });

  it('strips http protocol', () => {
    assert.equal(normalizeInput('http://example.com'), 'example.com');
  });

  it('strips www prefix', () => {
    assert.equal(normalizeInput('www.example.com'), 'example.com');
  });

  it('strips protocol and www', () => {
    assert.equal(normalizeInput('https://www.example.com'), 'example.com');
  });

  it('strips path from url', () => {
    assert.equal(normalizeInput('https://example.com/path?q=1'), 'example.com');
  });

  it('passes bare domain through', () => {
    assert.equal(normalizeInput('example.com'), 'example.com');
  });

  it('returns empty string for empty input', () => {
    assert.equal(normalizeInput(''), '');
  });

  it('returns empty string for whitespace-only input', () => {
    assert.equal(normalizeInput('   '), '');
  });
});

describe('buildDNRRulesForList', () => {
  it('returns empty array for empty list', () => {
    assert.deepEqual(buildDNRRulesForList([]), []);
  });

  it('returns empty array for null', () => {
    assert.deepEqual(buildDNRRulesForList(null), []);
  });

  it('returns empty array for undefined', () => {
    assert.deepEqual(buildDNRRulesForList(undefined), []);
  });

  it('creates block rules with correct structure', () => {
    const rules = buildDNRRulesForList(['youtube.com', 'twitter.com']);
    assert.equal(rules.length, 2);
    assert.equal(rules[0].id, 1000);
    assert.equal(rules[0].priority, 1);
    assert.equal(rules[0].action.type, 'block');
    assert.deepEqual(rules[0].condition.resourceTypes, ['main_frame']);
    assert.equal(rules[0].condition.urlFilter, '||youtube.com^');
    assert.equal(rules[1].id, 1001);
    assert.equal(rules[1].condition.urlFilter, '||twitter.com^');
  });

  it('normalizes entries with protocol and www', () => {
    const rules = buildDNRRulesForList(['https://www.youtube.com/feed']);
    assert.equal(rules.length, 1);
    assert.equal(rules[0].condition.urlFilter, '||youtube.com^');
  });

  it('skips empty and falsy entries', () => {
    const rules = buildDNRRulesForList(['youtube.com', '', null, 'twitter.com']);
    assert.equal(rules.length, 2);
  });

  it('assigns sequential ids starting at 1000', () => {
    const rules = buildDNRRulesForList(['a.com', 'b.com', 'c.com']);
    assert.equal(rules[0].id, 1000);
    assert.equal(rules[1].id, 1001);
    assert.equal(rules[2].id, 1002);
  });
});
