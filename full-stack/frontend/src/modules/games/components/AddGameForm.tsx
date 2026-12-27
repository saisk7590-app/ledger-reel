import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { GENRE_OPTIONS } from '@data/constants';
import { requiredString } from '@utils/validators';

const schema = z.object({
  title: requiredString,
  genre: requiredString,
  platform: requiredString,
  status: requiredString,
  hoursPlayed: z.coerce.number().min(0),
});

export type AddGameFormValues = z.infer<typeof schema>;

interface AddGameFormProps {
  formId: string;
  onSubmit: (values: AddGameFormValues) => void;
  defaultValues?: Partial<AddGameFormValues>;
}

const inputClass = 'w-full rounded-card border border-border bg-surface px-3 py-1.5 text-sm text-text';
const labelClass = 'mb-1 block text-xs font-medium text-muted';

export function AddGameForm({ formId, onSubmit, defaultValues }: AddGameFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<AddGameFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { genre: GENRE_OPTIONS[0], platform: 'PC', status: 'Backlog', hoursPlayed: 0, ...defaultValues },
  });

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div>
        <label className={labelClass}>Title</label>
        <input className={inputClass} {...register('title')} placeholder="e.g. Hades II" />
        {errors.title && <p className="mt-1 text-xs text-danger">{errors.title.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Genre</label>
          <select className={inputClass} {...register('genre')}>
            {GENRE_OPTIONS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Platform</label>
          <select className={inputClass} {...register('platform')}>
            <option>PC</option><option>PS5</option><option>PS4</option>
            <option>Xbox</option><option>Nintendo Switch</option><option>Mobile</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Status</label>
          <select className={inputClass} {...register('status')}>
            <option>Backlog</option><option>Playing</option><option>Completed</option><option>Dropped</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Hours played</label>
          <input type="number" className={inputClass} {...register('hoursPlayed')} />
        </div>
      </div>
    </form>
  );
}
