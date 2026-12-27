import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { GameItem } from '@data/models';

async function updateGameItem(item: GameItem): Promise<GameItem> {
  await new Promise((r) => setTimeout(r, 150));
  return item;
}

export function useUpdateGameItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateGameItem,
    onSuccess: (updated) => {
      queryClient.setQueryData<GameItem[]>(['games', 'library'], (old = []) =>
        old.map((i) => (i.id === updated.id ? updated : i)),
      );
      toast.success('Game updated');
    },
    onError: () => toast.error('Could not update game'),
  });
}
