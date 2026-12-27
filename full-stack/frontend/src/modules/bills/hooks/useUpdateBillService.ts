import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { BillService } from '@data/models';

async function updateBillService(item: BillService): Promise<BillService> {
  const res = await fetch(`/api/bills/services/${encodeURIComponent(item.id || item.name)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  });
  if (!res.ok) throw new Error('Failed to update service in database');
  return res.json();
}

export function useUpdateBillService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateBillService,
    onSuccess: (updated) => {
      queryClient.setQueryData<BillService[]>(['bills', 'services'], (old = []) =>
        old.map((i) => (i.id === updated.id ? updated : i)),
      );
      toast.success('Service updated');
    },
    onError: () => toast.error('Could not update service'),
  });
}
