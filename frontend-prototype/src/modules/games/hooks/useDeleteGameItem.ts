import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { GameItem } from '@data/models';

async function deleteGameItem(id: string): Promise<string> {
  await new Promise((r) => setTimeout(r, 150));
  return id;
}

export function useDeleteGameItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteGameItem,
    onSuccess: (id) => {
      queryClient.setQueryData<GameItem[]>(['games', 'library'], (old = []) => old.filter((i) => i.id !== id));
      toast.success('Game deleted');
    },
    onError: () => toast.error('Could not delete game'),
  });
}
