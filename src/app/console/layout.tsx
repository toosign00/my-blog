import type { PropsWithChildren } from 'react';
export const metadata = {
  title: 'Console',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};
export default function ConsoleLayout({ children }: PropsWithChildren) {
  return <div className='mx-auto max-w-app px-4'>{children}</div>;
}
