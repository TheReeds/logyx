export function cn(...classes: unknown[]) {
  return classes
    .filter(Boolean)
    .map((c) => {
      if (typeof c === 'object' && c !== null) {
        return Object.entries(c)
          .filter(([_, value]) => Boolean(value))
          .map(([key]) => key)
          .join(' ')
      }
      return String(c)
    })
    .join(' ')
}
