'use client';
import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import './WaySelect.scss';

type Choice = {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: ReactNode;
  detail?: string;
  note?: string;
  state?: 'playing' | 'failed' | 'pending' | 'listed';
};
type Props = {
  label: string;
  value: string;
  options: Choice[];
  onChange: (value: string) => void;
  onClose?: () => void;
  onOpen?: () => void;
  onPreview?: (value: string) => void;
  previewScope?: string;
  fallbackLabel?: string;
  icon?: ReactNode;
  className?: string;
  optionsClassName?: string;
  name?: string;
};
export function WaySelect({
  label,
  value,
  options,
  onChange,
  onClose,
  onOpen,
  onPreview,
  previewScope,
  fallbackLabel,
  icon,
  className = '',
  optionsClassName,
  name,
}: Props) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function cancelPreview() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }
  useEffect(() => cancelPreview, [previewScope, value]);
  function preview(item: Choice) {
    cancelPreview();
    if (onPreview && !item.disabled && item.value !== value)
      timer.current = setTimeout(() => onPreview(item.value), 95);
  }
  const current = options.find((item) => item.value === value);
  // Radix reserves the empty string for clearing the selection.
  const encode = (key: string) => 'v:' + key;
  const optionContent = (item: Choice, text: ReactNode) => (
    <>
      {item.icon}
      <span className="way-item-copy">
        {text}
        {(item.note || item.detail) && (
          <span className="way-meta">
            {item.detail}
            {item.note && <small>{item.note}</small>}
          </span>
        )}
      </span>
    </>
  );
  const classes = [
    'way-options',
    className === 'av-team' && 'way-audio',
    optionsClassName,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Select.Root
      name={name}
      onOpenChange={(open) => {
        if (!open) {
          cancelPreview();
          onClose?.();
        } else onOpen?.();
      }}
      value={encode(value)}
      disabled={!options.some((item) => !item.disabled)}
      onValueChange={(key) => onChange(key.slice(2))}
    >
      <Select.Trigger
        type="button"
        className={'way-select ' + className}
        aria-label={label}
        data-health={current?.state}
      >
        {current?.icon ?? icon}
        <span className="way-choice">
          {current?.label ?? fallbackLabel ?? label}
        </span>
        {current?.note && <small title={current.note}>{current.note}</small>}
        <Select.Icon asChild>
          <ChevronDown size={16} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={7}
          collisionPadding={10}
          className={classes}
        >
          <Select.Viewport>
            {options.map((item) => (
              <Select.Item
                className="way-option"
                value={encode(item.value)}
                key={item.value}
                disabled={item.disabled}
                textValue={item.label}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') preview(item);
                }}
                onPointerLeave={cancelPreview}
                onFocus={() => preview(item)}
                onBlur={cancelPreview}
                data-health={item.state}
              >
                {optionContent(
                  item,
                  <Select.ItemText>{item.label}</Select.ItemText>
                )}
                <Select.ItemIndicator>
                  <Check size={16} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
