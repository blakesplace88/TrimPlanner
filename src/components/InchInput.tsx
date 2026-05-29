import { useState, useEffect } from 'react';
import { parseInches, toFraction } from '../lib/geometry';

interface Props {
  label: string;
  hint?: string;
  value: number;         // internal decimal value
  onChange: (n: number) => void;
  className?: string;
}

export default function InchInput({ label, hint, value, onChange, className }: Props) {
  const [raw, setRaw] = useState(() => toFraction(value));
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState(false);

  // Sync display when value changes externally (e.g. reset)
  useEffect(() => {
    if (!focused) setRaw(toFraction(value));
  }, [value, focused]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const text = e.target.value;
    setRaw(text);
    const parsed = parseInches(text);
    if (parsed !== null && parsed > 0) {
      setError(false);
      onChange(parsed);
    } else if (text.trim().length > 0) {
      setError(true);
    }
  }

  function handleBlur() {
    setFocused(false);
    const parsed = parseInches(raw);
    if (parsed !== null && parsed > 0) {
      setRaw(toFraction(parsed)); // normalize to canonical fraction form
      setError(false);
    } else {
      setRaw(toFraction(value)); // revert to last valid value
      setError(false);
    }
  }

  return (
    <div className={['flex flex-col gap-1', className].filter(Boolean).join(' ')}>
      <label className="text-sm font-medium text-stone-600">{label}</label>
      {hint && <span className="text-xs text-stone-400">{hint}</span>}
      <div className="flex items-center">
        <input
          type="text"
          inputMode="decimal"
          value={raw}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          placeholder='e.g. 2 1/2 or 2.5'
          aria-label={label}
          className={[
            'w-36 border rounded-l px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-amber-500',
            error ? 'border-red-400 bg-red-50' : 'border-stone-300 bg-white',
          ].join(' ')}
        />
        <span className="border border-l-0 border-stone-300 rounded-r px-3 py-2 bg-stone-100 text-stone-500 text-sm select-none">
          in
        </span>
      </div>
      {error && (
        <span className="text-xs text-red-600">
          Use: whole number (48), decimal (2.5), or fraction (2 1/2 or 3/8)
        </span>
      )}
    </div>
  );
}
