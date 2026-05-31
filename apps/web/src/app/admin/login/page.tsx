'use client'

/**
 * T-07 — Admin login page
 *
 * Route: /admin/login
 * - Email + password form validated with react-hook-form + zod
 * - Calls POST /api/auth/login, stores access_token in cookie
 * - Redirects to /admin/dashboard on success
 * - Displays specific error messages:
 *   • INVALID_CREDENTIALS → "Email hoặc mật khẩu không đúng"
 *   • ACCOUNT_LOCKED      → "Tài khoản bị khoá tạm thời…"
 *   • Network/server      → "Không thể kết nối đến máy chủ"
 */

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Ti } from '@/lib/icons'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loginApi, AuthApiError } from '@/lib/api/auth'
import { setAccessToken } from '@/lib/auth-cookies'
import { cn } from '@/lib/utils'

// ─── Validation schema ────────────────────────────────────────────────────────

const loginSchema = z.object({
  email: z.string().min(1, 'Vui lòng nhập email').email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  remember_me: z.boolean(),
})

type LoginFormValues = z.infer<typeof loginSchema>

// ─── Inner component (uses useSearchParams — must be inside Suspense) ─────────

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') ?? '/admin/dashboard'

  // Prevent native form submission before React hydrates.
  // The submit button stays disabled (renders as a spinner) until this
  // useEffect fires, which only runs on the client after hydration.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    setHydrated(true)
  }, [])

  const [showPassword, setShowPassword] = useState(false)
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [isLocked, setIsLocked] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember_me: false as boolean },
  })

  const onSubmit = async (data: LoginFormValues) => {
    setGlobalError(null)
    setIsLocked(false)

    try {
      const response = await loginApi({
        email: data.email,
        password: data.password,
        remember_me: data.remember_me,
      })

      // Store access token in cookie for middleware to read
      setAccessToken(response.access_token, response.expires_in)

      toast.success('Đăng nhập thành công!')
      router.push(callbackUrl)
      router.refresh() // Sync server component cache
    } catch (err) {
      if (err instanceof AuthApiError) {
        if (err.code === 'ACCOUNT_LOCKED') {
          setIsLocked(true)
        }
        setGlobalError(err.message)
      } else {
        setGlobalError('Không thể kết nối đến máy chủ. Vui lòng thử lại.')
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 px-4">
      {/* Card */}
      <div className="w-full max-w-md rounded-xl border bg-card p-8 shadow-sm">
        {/* Header */}
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Ti name="lock" className="text-xl text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">PromptVault Admin</h1>
          <p className="text-sm text-muted-foreground">Đăng nhập để quản lý nội dung</p>
        </div>

        {/* Global error banner */}
        {globalError && (
          <div
            role="alert"
            className={cn(
              'mb-6 flex items-start gap-3 rounded-lg border p-4 text-sm',
              isLocked
                ? 'border-orange-200 bg-orange-50 text-orange-800'
                : 'border-destructive/30 bg-destructive/10 text-destructive'
            )}
          >
            <Ti name="shield-alert" className="mt-0.5 shrink-0 text-base" />
            <span>{globalError}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Ti
                name="mail"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="admin@example.com"
                disabled={isSubmitting}
                className={cn(
                  'pl-10',
                  errors.email && 'border-destructive focus-visible:ring-destructive'
                )}
                {...register('email')}
              />
            </div>
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="password">Mật khẩu</Label>
            <div className="relative">
              <Ti
                name="lock"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                disabled={isSubmitting}
                className={cn(
                  'pl-10 pr-10',
                  errors.password && 'border-destructive focus-visible:ring-destructive'
                )}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? (
                  <Ti name="eye-off" className="text-base" />
                ) : (
                  <Ti name="eye" className="text-base" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          {/* Remember me */}
          <div className="flex items-center gap-2">
            <input
              id="remember_me"
              type="checkbox"
              className="h-4 w-4 rounded border-input accent-primary"
              {...register('remember_me')}
            />
            <Label
              htmlFor="remember_me"
              className="cursor-pointer font-normal text-muted-foreground"
            >
              Nhớ đăng nhập (30 ngày)
            </Label>
          </div>

          {/* Submit — disabled until React hydrates to prevent native GET submission */}
          <Button type="submit" className="w-full" disabled={!hydrated || isSubmitting || isLocked}>
            {!hydrated ? (
              /* Skeleton state while JS loads */
              <>
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                Đang tải…
              </>
            ) : isSubmitting ? (
              <>
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                Đang đăng nhập…
              </>
            ) : (
              'Đăng nhập'
            )}
          </Button>
        </form>
      </div>

      {/* Footer */}
      <p className="mt-6 text-xs text-muted-foreground">
        PromptVault &copy; {new Date().getFullYear()} — Chỉ dành cho Admin
      </p>
    </div>
  )
}

// ─── Page export — wraps LoginForm in Suspense (required for useSearchParams) ─

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
