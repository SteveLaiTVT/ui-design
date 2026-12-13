import { version } from 'react'

export function inertWhen(inactive: boolean) {
  return inactive ? { inert: (version.startsWith('18.') ? '' : true) as boolean } : {}
}
