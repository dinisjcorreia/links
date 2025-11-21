'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

type Direction = 'up' | 'down'

async function getNextFolderPosition(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data, error } = await supabase
    .from('folders')
    .select('position')
    .eq('user_id', userId)

  if (error) {
    console.error('Error fetching folder positions:', error)
    return 1
  }

  const positions = (data ?? [])
    .map((item) => item.position)
    .filter((position): position is number => typeof position === 'number')

  const maxPosition = positions.length ? Math.max(...positions) : 0
  return maxPosition + 1
}

async function getNextLinkPosition(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  folderId: string | null
) {
  let query = supabase.from('links').select('position').eq('user_id', userId)
  query = folderId ? query.eq('folder_id', folderId) : query.is('folder_id', null)

  const { data, error } = await query

  if (error) {
    console.error('Error fetching link positions:', error)
    return 1
  }

  const positions = (data ?? [])
    .map((item) => item.position)
    .filter((position): position is number => typeof position === 'number')

  const maxPosition = positions.length ? Math.max(...positions) : 0
  return maxPosition + 1
}

export async function addLink(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const title = formData.get('title') as string
  const url = formData.get('url') as string
  const folderIdValue = formData.get('folder_id') as string | null
  const folderId = folderIdValue && folderIdValue.length > 0 ? folderIdValue : null

  if (!title || !url) {
    return { error: 'Title and URL are required' }
  }

  const position = await getNextLinkPosition(supabase, user.id, folderId)

  const { error } = await supabase.from('links').insert({
    user_id: user.id,
    title,
    url,
    folder_id: folderId,
    position,
  })

  if (error) {
    console.error('Error adding link:', error)
    return { error: 'Failed to add link' }
  }

  revalidatePath('/dashboard')
  revalidatePath('/')
}

export async function updateLink(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const id = formData.get('id') as string
  const title = formData.get('title') as string
  const url = formData.get('url') as string

  if (!id || !title || !url) {
    return { error: 'ID, Title and URL are required' }
  }

  const { error } = await supabase
    .from('links')
    .update({ title, url })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error updating link:', error)
    return { error: 'Failed to update link' }
  }

  revalidatePath('/dashboard')
  revalidatePath('/')
}

export async function deleteLink(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const id = formData.get('id') as string

  const { error } = await supabase.from('links').delete().eq('id', id).eq('user_id', user.id)

  if (error) {
    console.error('Error deleting link:', error)
    return { error: 'Failed to delete link' }
  }

  revalidatePath('/dashboard')
  revalidatePath('/')
}

export async function createFolder(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const title = formData.get('title') as string

  if (!title) {
    return { error: 'Title is required' }
  }

  const position = await getNextFolderPosition(supabase, user.id)

  const { error } = await supabase.from('folders').insert({
    user_id: user.id,
    title,
    position,
  })

  if (error) {
    console.error('Error creating folder:', error)
    return { error: 'Failed to create folder' }
  }

  revalidatePath('/dashboard')
  revalidatePath('/')
}

export async function reorderFolder(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const id = formData.get('id') as string
  const direction = formData.get('direction') as Direction

  if (!id || (direction !== 'up' && direction !== 'down')) {
    return { error: 'Invalid folder reorder request' }
  }

  const { data: folders, error } = await supabase
    .from('folders')
    .select('id, position, created_at')
    .eq('user_id', user.id)
    .order('position', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Error fetching folders for reorder:', error)
    return { error: 'Failed to reorder folders' }
  }

  const orderedFolders = (folders ?? []).map((folder, index) => ({
    ...folder,
    position: folder.position ?? index + 1,
  }))

  const currentIndex = orderedFolders.findIndex((folder) => folder.id === id)
  if (currentIndex === -1) {
    return { error: 'Folder not found' }
  }

  const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
  if (targetIndex < 0 || targetIndex >= orderedFolders.length) {
    return
  }

  const current = orderedFolders[currentIndex]
  const target = orderedFolders[targetIndex]

  const { error: firstUpdateError } = await supabase
    .from('folders')
    .update({ position: target.position })
    .eq('id', current.id)
    .eq('user_id', user.id)

  const { error: secondUpdateError } = await supabase
    .from('folders')
    .update({ position: current.position })
    .eq('id', target.id)
    .eq('user_id', user.id)

  if (firstUpdateError || secondUpdateError) {
    console.error('Error swapping folder positions:', firstUpdateError ?? secondUpdateError)
    return { error: 'Failed to reorder folders' }
  }

  if (swapError) {
    console.error('Error swapping folder positions:', swapError)
    return { error: 'Failed to reorder folders' }
  }

  revalidatePath('/dashboard')
  revalidatePath('/')
}

export async function deleteFolder(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const id = formData.get('id') as string

  // Note: Links inside the folder will have folder_id set to NULL due to ON DELETE SET NULL in schema
  const { error } = await supabase.from('folders').delete().eq('id', id).eq('user_id', user.id)

  if (error) {
    console.error('Error deleting folder:', error)
    return { error: 'Failed to delete folder' }
  }

  revalidatePath('/dashboard')
  revalidatePath('/')
}

export async function reorderLink(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const id = formData.get('id') as string
  const direction = formData.get('direction') as Direction
  const folderIdValue = formData.get('folder_id') as string | null
  const folderId = folderIdValue && folderIdValue.length > 0 ? folderIdValue : null

  if (!id || (direction !== 'up' && direction !== 'down')) {
    return { error: 'Invalid link reorder request' }
  }

  let query = supabase
    .from('links')
    .select('id, position, created_at, folder_id')
    .eq('user_id', user.id)
  query = folderId ? query.eq('folder_id', folderId) : query.is('folder_id', null)

  const { data: links, error } = await query
    .order('position', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Error fetching links for reorder:', error)
    return { error: 'Failed to reorder links' }
  }

  const orderedLinks = (links ?? []).map((link, index) => ({
    ...link,
    position: link.position ?? index + 1,
  }))

  const currentIndex = orderedLinks.findIndex((link) => link.id === id)
  if (currentIndex === -1) {
    return { error: 'Link not found' }
  }

  const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
  if (targetIndex < 0 || targetIndex >= orderedLinks.length) {
    return
  }

  const current = orderedLinks[currentIndex]
  const target = orderedLinks[targetIndex]

  const { error: firstUpdateError } = await supabase
    .from('links')
    .update({ position: target.position })
    .eq('id', current.id)
    .eq('user_id', user.id)

  const { error: secondUpdateError } = await supabase
    .from('links')
    .update({ position: current.position })
    .eq('id', target.id)
    .eq('user_id', user.id)

  if (firstUpdateError || secondUpdateError) {
    console.error('Error swapping link positions:', firstUpdateError ?? secondUpdateError)
    return { error: 'Failed to reorder links' }
  }

  revalidatePath('/dashboard')
  revalidatePath('/')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const username = formData.get('username') as string
  const full_name = formData.get('full_name') as string

  const { error } = await supabase
    .from('profiles')
    .update({ username, full_name })
    .eq('id', user.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  revalidatePath('/')
}

export async function updateAvatar(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const file = formData.get('avatar') as File
  if (!file) {
    return { error: 'No file uploaded' }
  }

  const fileExt = file.name.split('.').pop()
  const filePath = `${user.id}-${Math.random()}.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file)

  if (uploadError) {
    return { error: uploadError.message }
  }

  const { data: { publicUrl } } = supabase.storage
    .from('avatars')
    .getPublicUrl(filePath)

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_url: publicUrl })
    .eq('id', user.id)

  if (updateError) {
    return { error: updateError.message }
  }

  revalidatePath('/dashboard')
  revalidatePath('/')
}

export async function updateAccount(formData: FormData) {
  const supabase = await createClient()
  
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const updates: { email?: string; password?: string } = {}
  if (email) updates.email = email
  if (password) updates.password = password

  if (Object.keys(updates).length === 0) {
    return
  }

  const { error } = await supabase.auth.updateUser(updates)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/dashboard')
}
