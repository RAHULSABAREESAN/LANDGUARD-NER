type AuthErrorProps = {
  message?: string | null
  code?: string
}

export function AuthError({ message, code }: AuthErrorProps) {
  if (!message) return null

  return (
    <div
      role="alert"
      aria-live="polite"
      aria-atomic="true"
      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
      data-code={code}
    >
      {message}
    </div>
  )
}
