import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Edit, Trash2, FileText } from 'lucide-react'
import { supabase } from '@/api/supabaseClient'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alertDialog'

interface Tag {
  id: string
  name: string
}

export const TagManager = () => {
  const queryClient = useQueryClient()
  const [newTagName, setNewTagName] = useState('')
  const [editingTagId, setEditingTagId] = useState<string | null>(null)
  const [editingTagName, setEditingTagName] = useState('')

  // Состояние для удаления (какой тег хотим удалить)
  const [tagToDelete, setTagToDelete] = useState<Tag | null>(null)

  // Запрос тегов
  const { data: voteTags, isLoading } = useQuery<Tag[]>({
    queryKey: ['admin_vote_tags'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vote_tags')
        .select('*')
        .order('created_at', { ascending: true })
      if (error) throw error
      return data
    },
  })

  // Добавление тега
  const addTag = useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.from('vote_tags').insert({ name })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_vote_tags'] })
      queryClient.invalidateQueries({ queryKey: ['vote_tags'] })
      setNewTagName('')
    },
  })

  // Обновление тега
  const updateTag = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase.from('vote_tags').update({ name }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_vote_tags'] })
      queryClient.invalidateQueries({ queryKey: ['vote_tags'] })
      setEditingTagId(null)
    },
  })

  // Удаление тега
  const deleteTag = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('vote_tags').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_vote_tags'] })
      queryClient.invalidateQueries({ queryKey: ['vote_tags'] })
      setTagToDelete(null) // Закрываем модалку
    },
  })

  if (isLoading) return <p className="text-sm text-muted-foreground">Загрузка тегов...</p>

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
        <FileText className="w-6 h-6" /> Теги для голосования
      </h2>
      <div className="flex flex-col gap-4">
        {/* Форма добавления */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (newTagName.trim()) addTag.mutate(newTagName.trim())
          }}
          className="flex gap-2"
        >
          <Input
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            placeholder="Название нового тега"
            className="max-w-xs"
            maxLength={30}
          />
          <Button type="submit" disabled={!newTagName.trim() || addTag.isPending}>
            {addTag.isPending ? 'Добавление...' : 'Добавить'}
          </Button>
        </form>

        {/* Список тегов */}
        <div className="flex flex-col gap-2">
          {voteTags?.length === 0 && (
            <p className="text-sm text-muted-foreground">Тегов пока нет. Добавьте первый!</p>
          )}

          {voteTags?.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center justify-between p-3 border rounded-lg bg-card"
            >
              {editingTagId === tag.id ? (
                <div className="flex items-center gap-2 w-full">
                  <Input
                    value={editingTagName}
                    onChange={(e) => setEditingTagName(e.target.value)}
                    className="max-w-xs"
                    autoFocus
                  />
                  <Button
                    size="sm"
                    onClick={() => updateTag.mutate({ id: tag.id, name: editingTagName })}
                    disabled={!editingTagName.trim() || updateTag.isPending}
                  >
                    Сохранить
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditingTagId(null)}>
                    Отмена
                  </Button>
                </div>
              ) : (
                <>
                  <span className="font-medium">{tag.name}</span>
                  <div className="flex gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => {
                        setEditingTagId(tag.id)
                        setEditingTagName(tag.name)
                      }}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="destructive"
                      onClick={() => setTagToDelete(tag)} // <-- Открываем нашу модалку
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* КРАСИВАЯ МОДАЛКА УДАЛЕНИЯ */}
      <AlertDialog open={!!tagToDelete} onOpenChange={(open) => !open && setTagToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить тег?</AlertDialogTitle>
            <AlertDialogDescription>
              Вы уверены, что хотите удалить тег{' '}
              <span className="font-bold text-foreground">«{tagToDelete?.name}»</span>? Старые
              голоса, где он уже был использован, сохранятся.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => tagToDelete && deleteTag.mutate(tagToDelete.id)}
              disabled={deleteTag.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteTag.isPending ? 'Удаление...' : 'Удалить'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
