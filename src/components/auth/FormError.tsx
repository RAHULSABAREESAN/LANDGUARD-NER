type FormErrorProps = {
  message?: string
  id?: string
}

export function FormError({ message, id }: FormErrorProps) {
  return (
    <p
      id={id}
      className="min-h-[20px] text-sm text-red-600"
      role="alert"
      aria-live="assertive"
    >
      {message ?? ''}
    </p>
  )
}
