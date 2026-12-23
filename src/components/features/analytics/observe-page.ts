const depths = [25, 50, 75, 100];
export function observePage(
  path: string,
  capture: (name: string, data: Record<string, unknown>) => void
) {
  const view = crypto.randomUUID();
  const kind =
    path.startsWith('/posts/') && !path.startsWith('/posts/p/')
      ? 'post'
      : path.startsWith('/projects/')
        ? 'project'
        : 'page';
  function send(name: string, props: Record<string, unknown> = {}) {
    capture(name, { blog_view: view, path, kind, ...props });
  }
  const params = new URLSearchParams(location.search);
  function utm(key: string) {
    const value = params.get(`utm_${key}`);
    return value && /^[a-zA-Z0-9_-]{1,60}$/.test(value) ? value : undefined;
  }
  const ref = document.referrer ? new URL(document.referrer).hostname : '';
  send('$pageview', {
    source: utm('source') || (ref && ref !== location.hostname ? ref : 'direct'),
    medium: utm('medium'),
    campaign: utm('campaign'),
  });
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let active = 0;
  let pending = 0;
  let lastActivity = Date.now();
  let maxDepth = 0;
  let complete = false;
  function measure() {
    if (document.hidden) return;
    const body = document.querySelector('[data-post-body]');
    if (!body) return;
    const { top, height } = body.getBoundingClientRect();
    if (!height) return;
    const progress = ((innerHeight - top) / height) * 100;
    for (const depth of depths)
      if (progress >= depth && maxDepth < depth) send('post_scroll', { depth });
    maxDepth = Math.max(maxDepth, progress);
    if (!complete && active >= 30 && maxDepth >= 90) {
      complete = true;
      send('post_read_complete');
    }
  }
  const activity = () => {
    lastActivity = Date.now();
    measure();
  };
  const flush = () => {
    if (pending) {
      send('active_time', { seconds: pending });
      pending = 0;
    }
  };
  const timer = setInterval(() => {
    if (document.hidden || Date.now() - lastActivity > 30000) return;
    active++;
    pending++;
    if (pending >= 15) flush();
    measure();
  }, 1000);
  for (const event of ['scroll', 'keydown', 'pointerdown'])
    window.addEventListener(event, activity, options);
  document.addEventListener(
    'visibilitychange',
    () => (document.hidden ? flush() : activity()),
    options
  );
  window.addEventListener('pagehide', flush, options);
  document.addEventListener(
    'click',
    (e) => {
      const link = e.target instanceof Element ? e.target.closest('a,button') : null;
      const tag = link?.closest<HTMLElement>('[data-action]');
      const name = tag?.dataset.action;
      if (!name) return;
      const target = link instanceof HTMLAnchorElement ? link : undefined;
      send(name, {
        channel: tag?.dataset.channel ?? target?.hostname,
        target: name === 'recommend_click' ? target?.pathname : undefined,
      });
    },
    options
  );
  document.addEventListener(
    'copy',
    (e) => {
      if (
        !e.defaultPrevented &&
        e.isTrusted &&
        window.getSelection()?.anchorNode?.parentElement?.closest('pre code')
      )
        send('code_copy');
    },
    options
  );
  measure();
  return () => {
    controller.abort();
    clearInterval(timer);
    flush();
  };
}
