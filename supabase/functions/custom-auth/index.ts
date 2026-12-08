declare const Deno: any;
// @ts-ignore
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Явно указываем, что req имеет тип Request
serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { action, nickname, password, displayName, vkGuessName, securityQuestionId, securityAnswer } = await req.json()

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const hashBuffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nickname.trim().toLowerCase()))
    const hashHex = Array.from(new Uint8Array(hashBuffer)).map((b: number) => b.toString(16).padStart(2, '0')).join('')
    const email = `${hashHex.substring(0, 20)}@gmail.com`

    if (action === 'get_question') {
      const { data: profile, error } = await supabaseAdmin
        .from('profiles')
        .select('security_question_id')
        .eq('nickname', nickname)
        .single()

      if (error || !profile) throw new Error('Пользователь с таким никнеймом не найден')
      return new Response(JSON.stringify({ questionId: profile.security_question_id }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    if (action === 'register') {
      const { data: user, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          nickname,
          display_name: displayName,
          vk_guess_name: vkGuessName,
          security_question_id: securityQuestionId,
          security_answer_hash: securityAnswer,
        },
      })

            if (createError) {
        // Перехватываем ошибку о существующем пользователе
        if (createError.message.includes('already been registered') || createError.status === 422) {
          throw new Error('Пользователь с таким никнеймом уже существует')
        }
        throw createError
      }
      return new Response(JSON.stringify({ user: user.user }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    if (action === 'login') {
      const { data: profile, error: profileError } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('nickname', nickname)
        .single()

      if (profileError || !profile) throw new Error('Пользователь не найден')

      const { data: { user }, error: getUserError } = await supabaseAdmin.auth.admin.getUserById(profile.id)
      if (getUserError || !user) throw new Error('Ошибка получения пользователя')

      const supabaseClient = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_ANON_KEY')!
      )

      const { data: sessionData, error: loginError } = await supabaseClient.auth.signInWithPassword({
        email: user.email!,
        password,
      })

      if (loginError) {
        if (loginError.message === 'Invalid login credentials') {
          throw new Error('Неверный пароль')
        }
        throw loginError
      }
      return new Response(JSON.stringify({ session: sessionData.session, user: sessionData.user }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    throw new Error('Неизвестное действие')
  } catch (error: any) {
    // Явно указали тип any для error, чтобы получить доступ к error.message
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})