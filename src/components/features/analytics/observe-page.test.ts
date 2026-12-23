import { observePage } from './observe-page';

test('tracks only body milestones once and removes handlers on navigation', () => {
  document.body.innerHTML =
    '<div data-post-body></div><button data-action="resume_click">resume</button>';
  const body = document.querySelector('[data-post-body]') as HTMLElement;
  body.getBoundingClientRect = () => new DOMRect(0, 0, 100, innerHeight);
  const capture = jest.fn();
  const stop = observePage('/posts/example', capture);
  window.dispatchEvent(new Event('scroll'));
  document.querySelector('button')?.click();
  stop();
  document.querySelector('button')?.click();
  expect(capture.mock.calls.map(([event]) => event)).toEqual([
    '$pageview',
    'post_scroll',
    'post_scroll',
    'post_scroll',
    'post_scroll',
    'resume_click',
  ]);
  document.body.replaceChildren();
});
