import { mergeClasses } from './classes.js';
export function SkeletonPrimitive({ className, ...props }) {
  return <div className={mergeClasses('skeleton', className)} {...props} />;
}
