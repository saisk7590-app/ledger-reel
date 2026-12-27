import { useQuery } from '@tanstack/react-query';
import { trackerMock } from '@data/mock/trackerMock';
import type { TrackerItem } from '@data/models';

async function fetchTrackerItems(): Promise<TrackerItem[]> {
  try {
    const res = await fetch('/api/tracker');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    }
  } catch (err) {
    console.warn('Backend /api/tracker offline, using fallback mock data:', err);
  }
  return trackerMock;
}

export function useTrackerData() {
  return useQuery({ queryKey: ['tracker', 'items'], queryFn: fetchTrackerItems });
}
