import bcrypt from 'bcryptjs'

import { supabase } from '@/api/supabaseClient'

async function handleEdgeFunctionError(error: unknown): Promise<never> {
  const err = error as { context?: Response; message?: string }
  let errorMessage = err.message || 'Произошла ошибка'

  if (err.context && typeof err.context.json === 'function') {
    try {
      const body = await err.context.json()
      if (body && body.error) {
        errorMessage = body.error
      }
    } catch {
      // ignore parsing errors
    }
  }
  throw new Error(errorMessage)
}


export async function registerUser(payload: unknown) {
  const typedPayload = payload as { securityAnswer: string }
  const hashedAnswer = await bcrypt.hash(
    typedPayload.securityAnswer.trim().toLowerCase(),
    10,
  )

  const { data, error } = await supabase.functions.invoke('custom-auth', {
    body: { action: 'register', ...(payload as Record<string, unknown>), securityAnswer: hashedAnswer },
  })

  if (error) return handleEdgeFunctionError(error)
  if (data?.error) throw new Error(data.error)

  return data
}

export async function loginUser(nickname: string, password: string) {
  const { data, error } = await supabase.functions.invoke('custom-auth', {
    body: { action: 'login', nickname, password },
  })

  if (error) return handleEdgeFunctionError(error)
  if (data?.error) throw new Error(data.error)

  await supabase.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  })

  return data
}

export async function resetPassword(payload: { nickname: string; securityAnswer: string; newPassword: string }) {
  const { data, error } = await supabase.functions.invoke('reset-password', {
    body: payload,
  })

  if (error) return handleEdgeFunctionError(error)
  if (data?.error) throw new Error(data.error)
  return data
}

export async function getSecurityQuestion(nickname: string): Promise<number> {
  const { data, error } = await supabase.functions.invoke('custom-auth', {
    body: { action: 'get_question', nickname },
  })

  if (error) return handleEdgeFunctionError(error)
  if (data?.error) throw new Error(data.error)
  return data.questionId as number
}
