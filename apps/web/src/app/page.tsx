/**
 * Root route — redirects to /prompts.
 * T-17 will replace this with a hero + featured prompts landing page.
 */
import { redirect } from 'next/navigation'

export default function RootPage() {
  redirect('/prompts')
}
