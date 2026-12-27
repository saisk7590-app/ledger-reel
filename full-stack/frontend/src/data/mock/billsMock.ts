import type { BillService } from '@data/models';

export const billsMock: BillService[] = [
  { id: 'b1', name: 'Netflix', category: 'OTT', cost: 649, cycle: 'Monthly', status: 'Active', nextRenewal: '2026-10-05' },
  { id: 'b2', name: 'Spotify', category: 'OTT', cost: 119, cycle: 'Monthly', status: 'Active', nextRenewal: '2026-10-12' },
  { id: 'b3', name: 'Jio Fiber', category: 'Utilities', cost: 999, cycle: 'Monthly', status: 'Active', nextRenewal: '2026-10-02' },
  { id: 'b4', name: 'Amazon Prime', category: 'OTT', cost: 1499, cycle: 'Yearly', status: 'Active', nextRenewal: '2027-03-14' },
  { id: 'b5', name: 'Airtel Recharge', category: 'Recharges', cost: 599, cycle: 'Monthly', status: 'Paused', nextRenewal: null },
];
