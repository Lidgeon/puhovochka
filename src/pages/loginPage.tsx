import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronUp } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { loginUser } from '@/api/authApi'
import { RulesContent } from '@/components/rulesContent'

export const LoginPage = () => {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [nicknameError, setNicknameError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [isRulesOpen, setIsRulesOpen] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNicknameError(null)
    setLoading(true)

    if (nickname === '') {
      setNicknameError('Введите никнейм')
      setLoading(false)
      return
    }

    try {
      await loginUser(nickname, password)
      navigate('/profile')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка входа')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col min-h-150 bg-surface">
      {/* Картинка + форма входа */}
      <div className="flex flex-col md:flex-row flex-1">
        {/* Картинка: на мобильных сверху, на десктопе слева (как было) */}
        <div className="flex w-full md:w-3/5 md:p-0 items-center justify-center md:items-stretch">
          <img
            src="/login-page.jpg"
            alt="Пуховочка"
            className="w-full max-h-[40vh] md:max-h-[80vh] object-cover"
          />
        </div>

        {/* Форма (без изменений) */}
        <div className="flex w-full items-center justify-center overflow-y-auto py-8 md:w-2/5">
          <div className="w-full max-w-sm p-8">
            <h1 className="text-xl font-bold">Вход</h1>
            <form className="mt-4 flex flex-col gap-3" onSubmit={handleSubmit}>
              <Input
                placeholder="Никнейм"
                value={nickname}
                onChange={(event) => setNickname(event.target.value.replace(/\s/g, ''))}
                maxLength={32}
              />
              {nicknameError && <p className="text-base text-destructive">{nicknameError}</p>}
              <Input
                type="password"
                placeholder="Пароль"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              {error && <p className="text-base text-destructive">{error}</p>}
              <Button type="submit" disabled={loading}>
                {loading ? 'Вход...' : 'Войти'}
              </Button>
            </form>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <Link to="/register" className="text-primary hover:underline">
                Регистрация
              </Link>
              <Link to="/forgot-password" className="text-primary hover:underline">
                Восстановление пароля
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Аккордеон правил — ПОД обеими колонками */}
      <div className="border-t border-border">
        <div className="max-w-4xl mx-auto w-full px-4 py-4">
          <button
            type="button"
            onClick={() => setIsRulesOpen(!isRulesOpen)}
            className="flex items-center gap-2 w-full text-left hover:bg-primary/10 rounded-lg p-2 transition-colors cursor-pointer"
          >
            {' '}
            {isRulesOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            <h2 className="text-xl font-semibold">Правила конкурса</h2>
          </button>

          {isRulesOpen && (
            <div className="mt-3">
              <RulesContent />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
