'use client';

import { useEffect, useRef, useState } from 'react';
import { MONTHS, today } from '@/lib/dates';

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  title?: string;
  id?: string;
  className?: string;
}

export function DatePicker({
  value,
  onChange,
  placeholder = 'Pick date',
  title,
  id,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<{ y: number; m: number }>(() => {
    const base = /^\d{4}-\d\d-\d\d$/.test(value) ? value : today();
    return { y: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 };
  });
  const [pos, setPos] = useState<{ left: number; top: number }>({
    left: 0,
    top: 0,
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const calRef = useRef<HTMLDivElement>(null);

  const openCalendar = () => {
    const base = /^\d{4}-\d\d-\d\d$/.test(value) ? value : today();
    setView({ y: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 });
    setOpen(true);
  };

  useEffect(() => {
    if (!open || !inputRef.current || !calRef.current) return;
    const r = inputRef.current.getBoundingClientRect();
    const h = calRef.current.offsetHeight;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - 288));
    const top =
      r.bottom + 4 + h > window.innerHeight
        ? Math.max(8, r.top - h - 4)
        : r.bottom + 4;
    setPos({ left, top });
  }, [open, view]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        calRef.current &&
        !calRef.current.contains(target) &&
        inputRef.current &&
        !inputRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('click', onDocClick, true);
    return () => document.removeEventListener('click', onDocClick, true);
  }, [open]);

  const td = today();
  const off = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const numDays = new Date(view.y, view.m + 1, 0).getDate();

  const shiftMonth = (delta: number) => {
    setView((prev) => {
      let m = prev.m + delta;
      let y = prev.y;
      if (m < 0) {
        m = 11;
        y -= 1;
      } else if (m > 11) {
        m = 0;
        y += 1;
      }
      return { y, m };
    });
  };

  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  return (
    <>
      <input
        ref={inputRef}
        id={id}
        type="text"
        readOnly
        data-dp=""
        placeholder={placeholder}
        autoComplete="off"
        title={title}
        className={className}
        value={value}
        onClick={openCalendar}
      />
      {open && (
        <div
          ref={calRef}
          className="cal"
          style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
        >
          <div className="ch">
            <button type="button" onClick={() => shiftMonth(-1)}>
              ‹
            </button>
            <span>
              {MONTHS[view.m]} {view.y}
            </span>
            <button type="button" onClick={() => shiftMonth(1)}>
              ›
            </button>
          </div>
          <div className="cg">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
              <span key={d}>{d}</span>
            ))}
            {Array.from({ length: off }).map((_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: numDays }).map((_, idx) => {
              const d = idx + 1;
              const iso = `${view.y}-${String(view.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              return (
                <button
                  key={iso}
                  type="button"
                  className={`${iso === td ? 't' : ''} ${iso === value ? 's' : ''}`}
                  onClick={() => pick(iso)}
                >
                  {d}
                </button>
              );
            })}
          </div>
          <div className="cf">
            <button type="button" onClick={() => pick('')}>
              Clear
            </button>
            <button type="button" onClick={() => pick(today())}>
              Today
            </button>
          </div>
        </div>
      )}
    </>
  );
}
