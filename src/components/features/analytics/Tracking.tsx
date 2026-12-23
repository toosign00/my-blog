'use client';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { observePage } from './observe-page';

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const preference = 'blog-analytics-consent';
const testMode =
  process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_ANALYTICS_TEST === '1';
const enabled = (testMode || process.env.NEXT_PUBLIC_VERCEL_ENV === 'production') && !!key;
let client: import('posthog-js/dist/module.no-external').PostHog | undefined;

export function Tracking({ path }: { path: string }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!enabled || (!testMode && location.hostname !== 'toosign.me')) return;
    try {
      setChoice(localStorage.getItem(preference) ?? 'ask');
    } catch {
      return;
    }
    const sync = (e: StorageEvent) => {
      if (e.key === preference || e.key === null) setChoice(e.newValue ?? 'ask');
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    if (choice !== 'yes' || !key) {
      if (choice !== null && client) {
        client.opt_out_capturing();
      }
      return;
    }
    let cancelled = false;
    let stop: (() => void) | undefined;
    import('posthog-js/dist/module.no-external')
      .then(({ default: posthog }) => {
        if (cancelled) return;
        if (!client) {
          client = posthog.init(key, {
            api_host: testMode ? location.origin : 'https://us.i.posthog.com',
            opt_out_useragent_filter: testMode,
            request_batching: false,
            disable_compression: true,
            autocapture: false,
            capture_pageview: false,
            capture_pageleave: false,
            disable_session_recording: true,
            disable_surveys: true,
            disable_external_dependency_loading: true,
            advanced_disable_decide: true,
            person_profiles: 'never',
            capture_dead_clicks: false,
            disable_scroll_properties: true,
            save_referrer: false,
            save_campaign_params: false,
            before_send: (event) => {
              if (!event?.properties?.blog_view) return null;
              const props = event.properties;
              for (const name of Object.keys(props)) {
                if (
                  ![
                    'token',
                    'distinct_id',
                    '$device_id',
                    '$session_id',
                    '$window_id',
                    '$browser',
                    '$device_type',
                    '$os',
                    '$process_person_profile',
                    'blog_view',
                    'path',
                    'source',
                    'medium',
                    'campaign',
                    'channel',
                    'target',
                    'depth',
                    'seconds',
                    'kind',
                    '$current_url',
                    '$pathname',
                  ].includes(name)
                )
                  delete props[name];
              }
              props.$current_url = location.origin + props.path;
              props.$pathname = props.path;
              return event;
            },
          });
        }
        if (client?.has_opted_out_capturing()) client.opt_in_capturing();
        if (client) stop = observePage(path, (name, props) => client?.capture(name, props));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [choice, path]);
  function choose(value: string) {
    setChoice(value);
    setEditing(false);
    try {
      localStorage.setItem(preference, value);
    } catch {
      return;
    }
  }
  if (!choice) return null;
  return (
    <aside className='mx-auto max-w-app px-4 pb-6'>
      {choice === 'ask' || editing ? (
        <Card padding='md' className='column gap-3'>
          <p className='font-semibold'>방문 분석 설정</p>
          <p className='text-caption text-secondary'>
            동의하면 PostHog(미국)에 브라우저 식별자, 방문 경로와 유입 출처, 기기 정보, 클릭과
            스크롤 기록을 보내 콘텐츠 개선에 사용합니다. 하단에서 언제든 철회할 수 있습니다.
          </p>
          <div className='flex gap-2'>
            <Button onClick={() => choose('yes')}>동의</Button>
            <Button onClick={() => choose('no')}>{choice === 'yes' ? '동의 철회' : '거절'}</Button>
          </div>
        </Card>
      ) : (
        <Button variant='ghost' onClick={() => setEditing(true)}>
          방문 분석 설정
        </Button>
      )}
    </aside>
  );
}
