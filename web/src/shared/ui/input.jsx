import { mergeClasses } from './classes.js';
export function Input({ className, ...props }) {
  return <input className={mergeClasses('input', className)} {...props} />;
}
