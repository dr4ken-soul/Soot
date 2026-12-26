import { AppShell } from '@/components/AppShell';
import { getDataset } from '@/lib/dataset';

export const dynamic = 'force-dynamic';

export default function Home() {
  const ds = getDataset();
  return (
    <AppShell
      unit={ds.unit}
      release={ds.release}
      minVolume={ds.minVolume}
      maxVolume={ds.maxVolume}
      yearsDefault={ds.yearRange[1]}
    />
  );
}
