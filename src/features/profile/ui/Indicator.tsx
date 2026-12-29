'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useMotionEnabled } from '@/components/ui/motionPreference';
import './account.scss';

const items = ':scope > a, :scope > button, :scope > .av-drop > button';
const selected =
  '[aria-current="page"],[aria-pressed="true"],[data-current="true"]';
export function MagneticGroup({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = !useMotionEnabled();
  const [target, setTarget] = useState({
    visible: false,
    transform: 'translate3d(0px,0px,0) scale(1,1)',
  });
  const Tag = label ? 'nav' : 'div';
  useLayoutEffect(() => {
    const root = ref.current?.parentElement;
    if (!root) return;
    const group = root;
    const buttons = () =>
      Array.from(group.querySelectorAll<HTMLElement>(items));
    function update() {
      const list = buttons();
      const active = list.find((el) => el.matches(selected));
      const el =
        list.find((el) => el.querySelector(':scope > .way-pending')) ?? active;
      if (!el || !el.offsetWidth) {
        setTarget((old) => (old.visible ? { ...old, visible: false } : old));
        return;
      }
      let x = 0,
        y = 0;
      for (
        let node: HTMLElement | null = el;
        node && node !== group;
        node = node.offsetParent as HTMLElement | null
      ) {
        x += node.offsetLeft;
        y += node.offsetTop;
      }
      const transform = `translate3d(${x}px,${y}px,0) scale(${el.offsetWidth / 100},${el.offsetHeight / 40})`;
      setTarget((old) =>
        old.visible && old.transform === transform
          ? old
          : { visible: true, transform }
      );
    }
    const resize = new ResizeObserver(update);
    function observe() {
      resize.disconnect();
      resize.observe(group);
      buttons().forEach((el) => resize.observe(el));
      update();
    }
    const changes = new MutationObserver((records) => {
      if (records.some((r) => r.type === 'childList')) observe();
      else update();
    });
    changes.observe(group, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        'aria-current',
        'aria-pressed',
        'aria-expanded',
        'data-current',
      ],
    });
    observe();
    return () => {
      resize.disconnect();
      changes.disconnect();
    };
  }, []);
  return (
    <Tag className={className} aria-label={label} data-magnetic="">
      {children}
      <span
        ref={ref}
        aria-hidden
        className="way-indicator"
        style={{
          opacity: target.visible ? 1 : 0,
          transform: target.transform,
          transition: reduced
            ? 'none'
            : 'transform 240ms cubic-bezier(.22,1,.36,1), opacity 180ms ease',
        }}
      />
    </Tag>
  );
}
