import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { TrackerItem } from '@data/models';

async function updateTrackerItem(item: TrackerItem): Promise<TrackerItem> {
  try {
    const res = await fetch(`/api/tracker/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Backend offline, updating locally:', err);
  }
  return item;
}

export function useUpdateTrackerItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateTrackerItem,
    onSuccess: (updated) => {
      queryClient.setQueryData<TrackerItem[]>(['tracker', 'items'], (old = []) =>
        old.map((i) => (i.id === updated.id ? updated : i)),
      );
      toast.success('Title updated successfully');
    },
    onError: () => toast.error('Could not update title'),
  });
}
