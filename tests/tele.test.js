import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';

let dom;
let d;
beforeAll(() => {
  dom = new JSDOM(readFileSync('public/tele/index.html', 'utf8'), {
    url: 'https://example.test/simplfy/tele/',
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = () => {};
      w.matchMedia = () => ({ matches: false });
      w.IntersectionObserver = class { observe() {} disconnect() {} };
    },
  });
  d = dom.window.document;
});
beforeEach(() => search(''));
afterAll(() => dom.window.close());

const count = () => d.getElementById('count').textContent;
const questionOf = row => [...row.querySelector('dt').childNodes].slice(0, -1).map(n => n.textContent).join('').trim();
function search(text) {
  const box = d.getElementById('q');
  box.value = text;
  box.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  return [...d.querySelectorAll('#results .row')].map(row => ({
    question: questionOf(row),
    answer: row.querySelector('dd').textContent,
    type: row.querySelector('small').textContent.split(',')[0],
  }));
}

test('every question is unique and shows its answer and type', () => {
  const rows = [...d.querySelectorAll('#bank .row')];
  expect(rows.length).toBeGreaterThanOrEqual(1000);
  expect(new Set(rows.map(questionOf)).size).toBe(rows.length);
  for (const row of rows) {
    expect(row.querySelector('dd').textContent.trim()).not.toBe('');
    expect(row.querySelector('small').textContent.trim()).not.toBe('');
  }
  expect(count()).toBe(`${rows.length.toLocaleString('en-US')} questions`);
});

test('contents links reach all eight domains, heaviest first', () => {
  const links = [...d.querySelectorAll('#contents a')];
  expect(links).toHaveLength(8);
  for (const link of links) expect(d.querySelector(`${link.hash} h2`).textContent).toBe(link.textContent);
  const weights = links.map(link => parseInt(link.nextElementSibling.textContent, 10));
  expect(weights).toEqual([...weights].sort((a, b) => b - a));
});

test('a keyword shows matching questions with their answers', () => {
  const found = search('wsjf');
  expect(found[0]).toMatchObject({ question: 'What does WSJF stand for?', answer: 'Weighted Shortest Job First.' });
  expect(d.getElementById('bank').hidden).toBe(true);
  expect(d.querySelector('#results mark').textContent).toBe('WSJF');
});

test('a question type lists that type first and combines with a keyword', () => {
  expect(search('scenario').slice(0, 50).every(row => row.type === 'scenario')).toBe(true);
  const both = search('roadmap scenario').slice(0, 5);
  expect(both).toHaveLength(5);
  for (const row of both) {
    expect(row.type).toBe('scenario');
    expect(`${row.question} ${row.answer}`.toLowerCase()).toContain('roadmap');
  }
});

test('older SAFe names find the current ones', () => {
  expect(search('program board')[0].question).toContain('ART planning board');
  expect(search('scrum of scrums').some(row => row.question.includes('Coach Sync'))).toBe(true);
});

test('a whole pasted question shows the closest ones', () => {
  const found = search('A team votes two fingers on average in the confidence vote. What should it do next?');
  expect(count()).toMatch(/^No exact match, closest \d+$/);
  expect(found.slice(0, 3).some(row => row.answer.includes('reworks its plan'))).toBe(true);
});

test('no match says so, and clearing the box brings everything back', () => {
  expect(search('zzzz')).toHaveLength(0);
  expect(count()).toBe('No matches');
  expect(d.querySelector('#results .none').textContent).toContain('Try one key word');
  search('');
  expect(d.getElementById('results').hidden).toBe(true);
  expect(d.getElementById('bank').hidden).toBe(false);
});
