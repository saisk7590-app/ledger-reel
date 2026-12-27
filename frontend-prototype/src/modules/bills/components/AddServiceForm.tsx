import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BILL_CATEGORIES } from '@data/constants';
import { requiredString } from '@utils/validators';

const schema = z.object({
  name: requiredString,
  category: requiredString,
  cost: z.coerce.number().positive('Must be greater than 0'),
  cycle: requiredString,
  status: requiredString,
});

export type AddServiceFormValues = z.infer<typeof schema>;

interface AddServiceFormProps {
  formId: string;
  onSubmit: (values: AddServiceFormValues) => void;
  defaultValues?: Partial<AddServiceFormValues>;
}

const inputClass = 'w-full rounded-card border border-border bg-surface px-3 py-1.5 text-sm text-text';
const labelClass = 'mb-1 block text-xs font-medium text-muted';

export function AddServiceForm({ formId, onSubmit, defaultValues }: AddServiceFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<AddServiceFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: BILL_CATEGORIES[0], cycle: 'Monthly', status: 'Active', ...defaultValues },
  });

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div>
        <label className={labelClass}>Service name</label>
        <input className={inputClass} {...register('name')} placeholder="e.g. Netflix" />
        {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Category</label>
          <select className={inputClass} {...register('category')}>
            {BILL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Cost</label>
          <input type="number" className={inputClass} {...register('cost')} />
          {errors.cost && <p className="mt-1 text-xs text-danger">{errors.cost.message}</p>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Cycle</label>
          <select className={inputClass} {...register('cycle')}>
            <option>Monthly</option><option>Quarterly</option><option>Yearly</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Status</label>
          <select className={inputClass} {...register('status')}>
            <option>Active</option><option>Paused</option><option>Cancelled</option>
          </select>
        </div>
      </div>
    </form>
  );
}
