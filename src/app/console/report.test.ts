import { dates, summarize, type View } from './report';

test('counts entrances once per session and separates paths from engagement', () => {
  const view: View = {
    day: dates(1, 'Asia/Seoul')[0],
    visitor: 'a',
    session_id: '1',
    path: '/posts/example',
    kind: 'post',
    seconds: 35,
    depth: 75,
    actions: ['toc_click'],
    source: 'search',
    medium: '',
    campaign: '',
    country: 'KR',
    device: 'Mobile',
  };
  const views = [view, { ...view, path: '/about', kind: 'page', seconds: 5, actions: [] }];
  expect(summarize(views, 7, 'Traffic')[0].rows).toEqual([['search', 1]]);
  expect(summarize(views, 7, 'Overview')[0].rows.map((row) => row[1])).toEqual([1, 1, 2, 40]);
  expect(summarize(views, 7, 'Content')[0].rows[0]).toEqual([
    view.path,
    1,
    35,
    '100%',
    '100%',
    '100%',
    '0%',
  ]);
  expect(summarize(views, 7, 'Journey')[1].rows).toEqual([['/posts/example → /about', 1]]);
  expect(summarize(views, 7, 'Events')[0].rows).toEqual([['toc_click', 1]]);
  expect(summarize([], 7, 'Overview')).toEqual([]);
});
