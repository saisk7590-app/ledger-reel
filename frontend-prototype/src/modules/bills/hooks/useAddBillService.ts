import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { BillService } from '@data/models';

type NewBillService = Omit<BillService, 'id'>;

async function createBillService(item: NewBillService): Promise<BillService> {
  const res = await fetch('/api/bills/services', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  });
  if (!res.ok) throw new Error('Failed to create service in database');
  return res.json();
}

export function useAddBillService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBillService,
    onSuccess: (created) => {
      queryClient.setQueryData<BillService[]>(['bills', 'services'], (old = []) => [created, ...old]);
      toast.success('Service added');
    },
    onError: () => toast.error('Could not add service'),
  });
}
