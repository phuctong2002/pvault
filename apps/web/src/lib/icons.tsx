import { cn } from '@/lib/utils'

interface TiProps {
  name: string
  className?: string
}

export function Ti({ name, className }: TiProps) {
  return <i className={cn(`ti ti-${name}`, className)} />
}
