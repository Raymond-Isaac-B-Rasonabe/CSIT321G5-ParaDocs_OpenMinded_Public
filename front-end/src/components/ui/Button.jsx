export default function Button({ loading = false, children, className = '', ...props }) {
  return (
    <button
      disabled={loading || props.disabled}
      className={`h-11 w-full rounded-md bg-iris text-lg font-bold text-white transition-colors hover:bg-iris-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris disabled:cursor-not-allowed disabled:opacity-70 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}