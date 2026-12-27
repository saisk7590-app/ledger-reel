export type BillCategory = 'OTT' | 'Utilities' | 'Recharges' | 'Other';
export type BillCycle = 'Monthly' | 'Quarterly' | 'Yearly';

export interface BillService {
  id: string;
  name: string;
  category: BillCategory;
  cost: number;
  cycle: BillCycle;
  status: 'Active' | 'Paused' | 'Cancelled';
  nextRenewal: string | null;
}
