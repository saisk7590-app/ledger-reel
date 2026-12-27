import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { TrackerItem } from '@data/models';

type NewTrackerItem = Omit<TrackerItem, 'id'>;

async function createTrackerItem(item: NewTrackerItem): Promise<TrackerItem> {
  try {
    const res = await fetch('/api/tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Backend offline, adding locally:', err);
  }
  return { ...item, id: `t${Date.now()}` };
}

export function useAddTrackerItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTrackerItem,
    onSuccess: (created) => {
      queryClient.setQueryData<TrackerItem[]>(['tracker', 'items'], (old = []) => [created, ...old]);
      toast.success('Title added successfully');
    },
    onError: () => toast.error('Could not add title'),
  });
}
