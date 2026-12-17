import { mergeClasses } from './classes.js';
export function Badge({ className, ...props }) {
  return <span className={mergeClasses('chip', className)} {...props} />;
}
