import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { mergeClasses } from './classes.js';

const buttonVariants = cva('button', {
  variants: { variant: { default: 'button-primary', outline: 'button' } },
  defaultVariants: { variant: 'default' },
});
export function Button({ asChild = false, variant, className, ...props }) {
  const Component = asChild ? Slot : 'button';
  return <Component className={mergeClasses(buttonVariants({ variant }), className)} {...props} />;
}
