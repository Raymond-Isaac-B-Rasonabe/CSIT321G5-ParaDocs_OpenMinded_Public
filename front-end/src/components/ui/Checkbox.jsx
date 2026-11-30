import { useId } from 'react'

export default function Checkbox({ children, error, className = '', ...props }) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className={className}>
      <label htmlFor={id} className="flex items-start gap-2.5 text-xs leading-snug text-navy">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 h-4 w-4 shrink-0 accent-iris focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris"
          {...props}
        />
        <span>{children}</span>
      </label>
      {error && (
        <p id={errorId} className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}