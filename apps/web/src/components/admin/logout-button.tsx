'use client'

/**
 * Logout button for the admin header.
 * Calls POST /api/auth/logout, clears local cookie, redirects to /admin/login.
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { logoutApi } from '@/lib/api/auth'
import { clearAccessToken, getAccessToken } from '@/lib/auth-cookies'

export function LogoutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleLogout = async () => {
    setLoading(true)
    try {
      const token = getAccessToken()
      if (token) {
        await logoutApi(token)
      }
    } catch {
      // Non-critical — clear local state regardless
    } finally {
      clearAccessToken()
      toast.success('Đã đăng xuất.')
      router.push('/admin/login')
      router.refresh()
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleLogout}
      disabled={loading}
      className="gap-1.5 text-muted-foreground hover:text-foreground"
    >
      <LogOut className="h-4 w-4" />
      {loading ? 'Đang đăng xuất…' : 'Đăng xuất'}
    </Button>
  )
}
