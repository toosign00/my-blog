import { Dashboard } from '../_components/Dashboard';
export default async function Page({ searchParams }: PageProps<'/console/analytics'>) {
  const { days, tab } = await searchParams;
  return (
    <Dashboard
      days={days === '7' ? 7 : days === '90' ? 90 : 30}
      tab={typeof tab === 'string' ? tab : 'Overview'}
    />
  );
}
