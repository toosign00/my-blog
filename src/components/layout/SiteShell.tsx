'use client';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { usePathname } from 'next/navigation';
import type { PropsWithChildren } from 'react';
import { Tracking } from '@/components/features/analytics/Tracking';
import { Layout } from './Root';

export function SiteShell({ children }: PropsWithChildren) {
  const path = usePathname();
  if (path === '/console' || path.startsWith('/console/'))
    return <main className='py-10'>{children}</main>;
  return (
    <>
      <Layout>{children}</Layout>
      <Analytics
        beforeSend={(event) =>
          new URL(event.url, location.origin).pathname.startsWith('/console') ? null : event
        }
      />
      <SpeedInsights />
      <Tracking path={path} />
    </>
  );
}
