import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { GameItem } from '@data/models';

type NewGameItem = Omit<GameItem, 'id'>;

async function createGameItem(item: NewGameItem): Promise<GameItem> {
  await new Promise((r) => setTimeout(r, 150));
  return { ...item, id: `g${Date.now()}` };
}

export function useAddGameItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGameItem,
    onSuccess: (created) => {
      queryClient.setQueryData<GameItem[]>(['games', 'library'], (old = []) => [created, ...old]);
      toast.success('Game added');
    },
    onError: () => toast.error('Could not add game'),
  });
}
