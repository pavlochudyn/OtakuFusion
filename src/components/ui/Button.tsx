import type { ComponentProps } from 'react';
import './Button.scss';
type Props = ComponentProps<'button'> & {
  busy?: boolean;
  tone?: 'primary' | 'glass' | 'quiet' | 'danger';
};
export function Button({
  type = 'button',
  busy = false,
  tone = 'glass',
  className = '',
  disabled,
  ...props
}: Props) {
  return (
    <button
      {...props}
      type={type}
      className={('way-button way-button--' + tone + ' ' + className).trim()}
      disabled={busy || disabled}
      aria-busy={busy}
    />
  );
}
