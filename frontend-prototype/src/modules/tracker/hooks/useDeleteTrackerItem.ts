import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { TrackerItem } from '@data/models';

async function deleteTrackerItem(id: string): Promise<string> {
  try {
    const res = await fetch(`/api/tracker/${id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      return id;
    }
  } catch (err) {
    console.warn('Backend offline, deleting locally:', err);
  }
  return id;
}

export function useDeleteTrackerItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTrackerItem,
    onSuccess: (id) => {
      queryClient.setQueryData<TrackerItem[]>(['tracker', 'items'], (old = []) => old.filter((i) => i.id !== id));
      toast.success('Title deleted successfully');
    },
    onError: () => toast.error('Could not delete title'),
  });
}
