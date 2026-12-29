import { Mail } from 'lucide-react'

export function ContactEmail({ email, className }: { email?: string | null; className?: string }) {
  if (!email || !/^[^\s@?#&%,;]+@[^\s@?#&%,;]+$/.test(email)) return null
  return (
    <a className={className} href={'mailto:' + email}>
      <Mail size={17} aria-hidden />
      <span style={{ overflowWrap: 'anywhere' }}>{email}</span>
    </a>
  )
}
