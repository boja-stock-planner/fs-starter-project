import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function mergeClasses(...classes) {
  return twMerge(clsx(classes));
}
