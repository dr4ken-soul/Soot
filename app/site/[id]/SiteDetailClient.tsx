'use client';

import { useState } from 'react';
import { SiteDetailPanel, type SiteDetailData } from '@/components/SiteDetailPanel';

export function SiteDetailClient({
  data,
  defaultYear,
}: {
  data: SiteDetailData;
  defaultYear: number;
}) {
  const [year, setYear] = useState(defaultYear);
  return <SiteDetailPanel data={data} year={year} onSelectYear={setYear} showBack={false} />;
}
