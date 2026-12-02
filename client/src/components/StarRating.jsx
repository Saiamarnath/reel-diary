import { useState } from 'react';

const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.6l2.85 6.08 6.65.78-4.92 4.56 1.3 6.58L12 17.3l-5.88 3.3 1.3-6.58L2.5 9.46l6.65-.78z" />
  </svg>
);

/** 5-star rating with half-star precision. Pass onChange to make it interactive. */
export default function StarRating({ value = 0, onChange, size = 22, readOnly = !onChange }) {
  const [hover, setHover] = useState(null);
  const shown = hover ?? value;

  return (
    <div
      className={`stars ${readOnly ? 'stars--ro' : ''}`}
      style={{ '--star': `${size}px` }}
      onMouseLeave={() => setHover(null)}
      role={readOnly ? 'img' : 'radiogroup'}
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, shown - (i - 1)));
        return (
          <span key={i} className="star">
            <Star />
            <span className="star__fill" style={{ width: `${fill * 100}%` }}>
              <Star />
            </span>
            {!readOnly && (
              <>
                <button
                  type="button"
                  className="star__half star__half--l"
                  aria-label={`${i - 0.5} stars`}
                  onMouseEnter={() => setHover(i - 0.5)}
                  onFocus={() => setHover(i - 0.5)}
                  onClick={() => onChange(i - 0.5)}
                />
                <button
                  type="button"
                  className="star__half star__half--r"
                  aria-label={`${i} stars`}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={() => onChange(i)}
                />
              </>
            )}
          </span>
        );
      })}
    </div>
  );
}
