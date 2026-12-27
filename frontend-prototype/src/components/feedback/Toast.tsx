import { Toaster } from 'sonner';

// Mounted once in App.tsx. Call `toast.success('Movie Added')` etc.
// from anywhere via `import { toast } from 'sonner'`.
export function ToastProvider() {
  return <Toaster position="bottom-right" richColors closeButton />;
}
