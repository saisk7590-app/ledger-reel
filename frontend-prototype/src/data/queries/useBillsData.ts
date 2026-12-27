import { useQuery } from '@tanstack/react-query';
import { billsMock } from '@data/mock/billsMock';
import type { BillService } from '@data/models';

async function fetchBillServices(): Promise<BillService[]> {
  try {
    const res = await fetch('/api/bills/services');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    }
  } catch (err) {
    console.warn('Backend /api/bills/services offline, using fallback data:', err);
  }
  return billsMock;
}

export function useBillsData() {
  return useQuery({ queryKey: ['bills', 'services'], queryFn: fetchBillServices });
}
