import { Button } from '@components/ui';
import { Upload, Download } from 'lucide-react';

// Wired to SheetJS (xlsx) once the backend/format is finalized.
export function ImportExportPanel() {
  return (
    <div className="flex gap-2">
      <Button variant="ghost"><Upload size={15} /> Import Excel</Button>
      <Button variant="ghost"><Download size={15} /> Export Excel</Button>
    </div>
  );
}
