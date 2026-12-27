import { z } from 'zod';

export const requiredString = z.string().min(1, 'Required');
export const positiveNumber = z.number().positive('Must be greater than 0');
export const isoDateString = z.string().min(1, 'Required');
