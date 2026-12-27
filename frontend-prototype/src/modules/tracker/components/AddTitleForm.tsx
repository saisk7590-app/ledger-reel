import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TYPE_OPTIONS, STATUS_OPTIONS, REGION_OPTIONS } from '@data/constants';
import { requiredString } from '@utils/validators';

// Field layout only — validation + submit wiring lives here, next to the
// fields it defines. FormModal (components/modal) stays generic.
const schema = z.object({
  title: requiredString,
  type: requiredString,
  status: requiredString,
  region: requiredString,
  language: requiredString,
  industry: requiredString,
  releaseYear: z.coerce.number().min(1900).max(2100),
});

export type AddTitleFormValues = z.infer<typeof schema>;

interface AddTitleFormProps {
  formId: string;
  onSubmit: (values: AddTitleFormValues) => void;
  defaultValues?: Partial<AddTitleFormValues>;
}

const inputClass = 'w-full rounded-card border border-border bg-surface px-3 py-1.5 text-sm text-text';
const labelClass = 'mb-1 block text-xs font-medium text-muted';

export function AddTitleForm({ formId, onSubmit, defaultValues }: AddTitleFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<AddTitleFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: TYPE_OPTIONS[0], status: STATUS_OPTIONS[0], region: REGION_OPTIONS[0],
      releaseYear: new Date().getFullYear(), ...defaultValues,
    },
  });

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div>
        <label className={labelClass}>Title</label>
        <input className={inputClass} {...register('title')} placeholder="e.g. Andor" />
        {errors.title && <p className="mt-1 text-xs text-danger">{errors.title.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Type</label>
          <select className={inputClass} {...register('type')}>
            {TYPE_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Status</label>
          <select className={inputClass} {...register('status')}>
            {STATUS_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Region</label>
          <select className={inputClass} {...register('region')}>
            {REGION_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Release year</label>
          <input type="number" className={inputClass} {...register('releaseYear')} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Language</label>
          <input className={inputClass} {...register('language')} placeholder="e.g. English" />
        </div>
        <div>
          <label className={labelClass}>Industry</label>
          <input className={inputClass} {...register('industry')} placeholder="e.g. Hollywood" />
        </div>
      </div>
    </form>
  );
}
