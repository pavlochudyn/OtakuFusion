import { useEffect, useState } from 'react';
import { getKyivScheduleDateString } from '@/lib/schedule/schedule-timezone';

/** Today in Kyiv. Follows midnight while the page stays open. */
export function useKyivToday(today: string) {
  // The ISR snapshot may have been rendered before Kyiv midnight.
  const [base, setBase] = useState(today);
  useEffect(() => {
    const refresh = () => setBase(getKyivScheduleDateString());
    refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return base;
}
