'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function addLink(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const title = formData.get('title') as string
  const url = formData.get('url') as string
  const folderId = formData.get('folder_id') as string | null

  if (!title || !url) {
    return { error: 'Title and URL are required' }
  }

  const { error } = await supabase.from('links').insert({
    user_id: user.id,
    title,
    url,
    folder_id: folderId || null,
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

  const { error } = await supabase.from('folders').insert({
    user_id: user.id,
    title,
  })

  if (error) {
    console.error('Error creating folder:', error)
    return { error: 'Failed to create folder' }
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
