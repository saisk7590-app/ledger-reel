import { useQuery } from '@tanstack/react-query';
import { masterDataMock } from '@data/mock/masterDataMock';

async function fetchMasterData() {
  await new Promise((r) => setTimeout(r, 100));
  return masterDataMock;
}

export function useMasterData() {
  return useQuery({ queryKey: ['masterdata'], queryFn: fetchMasterData });
}
