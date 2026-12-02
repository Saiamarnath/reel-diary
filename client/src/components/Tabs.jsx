export default function Tabs({ value, onChange, options, small }) {
  return (
    <div className={`tabs ${small ? 'tabs--sm' : ''}`} role="tablist">
      {options.map(([val, label]) => (
        <button
          key={val}
          role="tab"
          aria-selected={value === val}
          className={`tab ${value === val ? 'is-active' : ''}`}
          onClick={() => onChange(val)}
          type="button"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
