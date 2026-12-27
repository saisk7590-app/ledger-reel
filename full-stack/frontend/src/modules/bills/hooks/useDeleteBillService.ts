import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { BillService } from '@data/models';

async function deleteBillService(id: string): Promise<string> {
  const res = await fetch(`/api/bills/services/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete service in database');
  return id;
}

export function useDeleteBillService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteBillService,
    onSuccess: (id) => {
      queryClient.setQueryData<BillService[]>(['bills', 'services'], (old = []) => old.filter((i) => i.id !== id));
      toast.success('Service deleted');
    },
    onError: () => toast.error('Could not delete service'),
  });
}
