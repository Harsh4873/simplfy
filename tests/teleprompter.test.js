import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { afterEach, expect, test } from 'vitest';

const html = readFileSync('public/tele/index.html', 'utf8');
let dom;
function open(hash = '', savedView) {
  dom = new JSDOM(html, {
    url: `https://example.test/simplfy/tele/${hash}`,
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = () => {};
      w.HTMLElement.prototype.scrollIntoView = () => {};
      if (savedView) w.localStorage.setItem('tele-reading-view', savedView);
    },
  });
  return dom.window.document;
}
const shown = d => [...d.querySelectorAll('main > section')].filter(s => !s.hidden).map(s => s.id);
function swipe(d, dx, dy) {
  const target = d.getElementById('script');
  for (const [type, touches, changedTouches] of [
    ['touchstart', [{clientX: 200, clientY: 200}], []],
    ['touchend', [], [{clientX: 200 + dx, clientY: 200 + dy}]],
  ]) {
    const e = new dom.window.Event(type, {bubbles: true});
    Object.defineProperties(e, {touches: {value: touches}, changedTouches: {value: changedTouches}});
    target.dispatchEvent(e);
  }
}
afterEach(() => dom?.window.close());

test('cards stop at both ends of the three speaking slides', () => {
  const d = open();
  expect(shown(d)).toEqual(['slide-1']);
  expect(d.getElementById('previousCard').disabled).toBe(true);
  d.getElementById('nextCard').click();
  expect(shown(d)).toEqual(['slide-2']);
  for (let i = 0; i < 20; i++) d.getElementById('nextCard').click();
  expect(shown(d)).toEqual(['slide-3']);
  expect(d.getElementById('nextCard').disabled).toBe(true);
  d.getElementById('resetScroll').click();
  expect(shown(d)).toEqual(['slide-1']);
  expect(d.getElementById('slide-4')).toBeNull();
});

test('scroll view shows all active slides and remembers the mode', () => {
  const d = open('#slide-3');
  expect(shown(d)).toEqual(['slide-3']);
  d.getElementById('scrollView').click();
  expect(shown(d)).toHaveLength(3);
  expect(d.getElementById('cardControls').hidden).toBe(true);
  expect(d.getElementById('autoScroll').disabled).toBe(false);
  expect(dom.window.localStorage.getItem('tele-reading-view')).toBe('scroll');
  for (const card of d.querySelectorAll('main > section')) {
    const atOrAfter = ['slide-3', 'slide-4'].includes(card.id);
    card.getBoundingClientRect = () => ({bottom: atOrAfter ? 500 : -20});
  }
  d.getElementById('cardView').click();
  expect(shown(d)).toEqual(['slide-3']);
  expect(d.getElementById('autoScroll').disabled).toBe(true);
});

test('horizontal swipes navigate while vertical scrolling and slider keys do not', () => {
  const d = open('#slide-2');
  swipe(d, -100, 10);
  expect(shown(d)).toEqual(['slide-3']);
  swipe(d, 20, -150);
  expect(shown(d)).toEqual(['slide-3']);
  swipe(d, 100, 5);
  expect(shown(d)).toEqual(['slide-2']);
  d.getElementById('nextCard').dispatchEvent(new dom.window.KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
  expect(shown(d)).toEqual(['slide-3']);
  d.getElementById('fontSizeSlider').dispatchEvent(new dom.window.KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
  expect(shown(d)).toEqual(['slide-3']);
});

test('jump links choose cards and saved scroll mode restores continuous reading', () => {
  const d = open();
  d.querySelector('a[href="#slide-3"]').click();
  expect(shown(d)).toEqual(['slide-3']);
  expect(dom.window.location.hash).toBe('#slide-3');
  expect(d.querySelector('[aria-current="step"]').hash).toBe('#slide-3');
  expect(d.getElementById('cardStatus').textContent).toContain('Slide 3');
  dom.window.close();
  const restored = open('', 'scroll');
  expect(shown(restored)).toHaveLength(3);
  expect(restored.getElementById('scrollView').getAttribute('aria-pressed')).toBe('true');
});

test('slides 1 through 3 say the opening script', () => {
  const d = open();
  const sections = [...d.querySelectorAll('main > section')];
  expect(sections.map(s => s.id)).toEqual(['slide-1', 'slide-2', 'slide-3']);
  const spoken = sections.map(section => [...section.querySelectorAll('.question')].map(p => p.textContent).join(' '));
  expect(spoken[0]).toContain('my name is Harsh Dave');
  expect(spoken[0]).toContain('Mariano, Advait, and Xianshun');
  expect(spoken[0]).toContain("we're Group 0");
  expect(spoken[0]).toContain('Workload-Aware Calendar, or WAC for short');
  expect(spoken[0]).toContain('sits right on top of Google Calendar');
  expect(spoken[1]).toContain('a quick quiz and a lab that takes several hours');
  expect(spoken[1]).toContain('the effort behind each deadline');
  expect(spoken[2]).toContain('the arrows make a loop');
  expect(spoken[2]).toContain('[next speaker]');
  expect(sections.map(section => section.querySelector('h2').textContent)).toEqual([
    'Slide 1, title · about 20 seconds',
    'Slide 2, motivation and problem · about 45 seconds',
    'Slide 3, introduction and the diagram · about 60 seconds',
  ]);
  for (const line of spoken) expect(line).not.toMatch(/seconds/);
});
