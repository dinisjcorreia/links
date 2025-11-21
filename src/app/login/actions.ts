'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()

  // type-casting here for convenience
  // in a real app, you might want to validate these
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    redirect('/login?error=Could not authenticate user')
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const username = formData.get('username') as string

  // Check if username exists
  const { data: existingUser } = await supabase
    .from('profiles')
    .select('username')
    .eq('username', username)
    .single()

  if (existingUser) {
     redirect('/login?message=Username already taken')
  }

  const { error, data } = await supabase.auth.signUp({
    email,
    password,
    options: {
        data: {
            username: username
        }
    }
  })

  if (error) {
    redirect('/login?error=Could not authenticate user')
  }
  
  // Create profile manually if trigger fails or just to be safe/explicit
  // Ideally triggers handle this, but for simplicity we can do it here if we want
  // However, the schema has a trigger usually? No, I didn't add a trigger in the schema.sql
  // I should probably add a trigger or insert the profile here.
  // Let's insert the profile here.
  
  if (data.user) {
      await supabase.from('profiles').insert({
          id: data.user.id,
          username: username,
          full_name: username, // Default full name
      })
  }

  revalidatePath('/', 'layout')
  redirect('/login?message=Account created successfully')
}
