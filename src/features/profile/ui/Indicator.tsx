'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useMotionEnabled } from '@/components/ui/motionPreference';
import { LazyMotion } from 'motion/react';
import * as m from 'motion/react-m';
import './account.scss';

const features = () =>
  import('./pill-features').then((module) => module.default);
const items = ':scope > a, :scope > button, :scope > .av-drop > button';
const selected =
  '[aria-current="page"],[aria-pressed="true"],[data-current="true"]';
// Tune the glide here. Size changes use scale, never animated CSS width.
const glide = { duration: 0.31, ease: [0.22, 1, 0.36, 1] as const };

export function MagneticGroup({
  children,
  className,
  label,
  activeOnly = false,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
  activeOnly?: boolean;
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
    let hover: HTMLElement | undefined;
    let focus: HTMLElement | undefined;
    const buttons = () =>
      Array.from(group.querySelectorAll<HTMLElement>(items));
    const find = (e: Event) =>
      buttons().find((el) => el.contains(e.target as Node));
    function update() {
      const list = buttons();
      const active = list.find((el) => el.matches(selected));
      const el = activeOnly
        ? (list.find((el) => el.querySelector(':scope > .way-pending')) ??
          active)
        : ((hover && list.includes(hover) ? hover : null) ??
          (focus && list.includes(focus) ? focus : null) ??
          list.find((el) => el.matches('[aria-expanded="true"]')) ??
          active);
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
    function over(e: PointerEvent) {
      if (e.pointerType === 'touch') return;
      hover = find(e);
      update();
    }
    function leave() {
      hover = undefined;
      update();
    }
    function enter(e: FocusEvent) {
      const el = find(e);
      focus = el?.matches(':focus-visible') ? el : undefined;
      update();
    }
    function blur() {
      focus = undefined;
      update();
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
    if (!activeOnly) {
      group.addEventListener('pointerover', over);
      group.addEventListener('pointerleave', leave);
      group.addEventListener('focusin', enter);
      group.addEventListener('focusout', blur);
    }
    observe();
    return () => {
      resize.disconnect();
      changes.disconnect();
      group.removeEventListener('pointerover', over);
      group.removeEventListener('pointerleave', leave);
      group.removeEventListener('focusin', enter);
      group.removeEventListener('focusout', blur);
    };
  }, [activeOnly]);
  return (
    <Tag className={className} aria-label={label} data-magnetic="">
      {children}
      {activeOnly ? (
        <span
          ref={ref}
          aria-hidden
          className="way-indicator"
          style={{
            opacity: target.visible ? 1 : 0,
            transform: target.transform,
            transition: reduced
              ? 'none'
              : 'transform 380ms cubic-bezier(.22,1,.36,1), opacity 180ms ease',
          }}
        />
      ) : (
        <LazyMotion features={features} strict>
          <m.span
            ref={ref}
            aria-hidden
            className="way-indicator"
            initial={false}
            animate={{
              opacity: target.visible ? 1 : 0,
              transform: target.transform,
            }}
            transition={
              reduced
                ? { duration: 0 }
                : { ...glide, opacity: { duration: 0.12 } }
            }
          />
        </LazyMotion>
      )}
    </Tag>
  );
}
