
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { updateProfile, updateAvatar, updateAccount, signOut } from '../actions'

export default async function Settings() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('username, full_name, avatar_url')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-white selection:text-black">
      <nav className="border-b border-neutral-800 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14 items-center">
            <a href="/dashboard" className="flex items-center gap-4 hover:opacity-80 transition-opacity">
              <img src="/logo.png" alt="Links Logo" className="h-8 w-8 rounded-full border border-neutral-800" />
              <span className="font-medium text-sm tracking-tight">Links</span>
            </a>
            <div className="flex items-center gap-4">
              <a href="/dashboard" className="text-xs font-medium text-neutral-400 hover:text-white transition-colors">
                Dashboard
              </a>
              <span className="text-neutral-500 text-xs font-mono">
                {profile?.username || user.email}
              </span>
              <form action={signOut}>
                <button className="text-xs font-medium text-neutral-400 hover:text-white transition-colors">
                  Log out
                </button>
              </form>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-12">
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-white">
              Settings
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              Manage your profile and account settings.
            </p>
          </div>

          <div className="space-y-8">
            {/* Avatar */}
            <div className="bg-neutral-900/30 border border-neutral-800 rounded-lg p-4 space-y-4">
                <h3 className="text-sm font-medium text-white">Avatar</h3>
                <div className="flex items-center gap-4">
                    {profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt="Avatar" className="h-16 w-16 rounded-full object-cover border border-neutral-800" />
                    ) : (
                        <div className="h-16 w-16 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-white font-medium">
                            {(profile?.username || '?').charAt(0).toUpperCase()}
                        </div>
                    )}
                    <form action={updateAvatar} className="flex-1">
                        <label className="block text-xs text-neutral-500 mb-2">Upload new avatar</label>
                        <div className="flex gap-2">
                            <input type="file" name="avatar" accept="image/*" className="text-xs text-neutral-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-neutral-800 file:text-white hover:file:bg-neutral-700" required />
                            <button type="submit" className="bg-white text-black px-3 py-2 rounded text-xs font-medium hover:bg-neutral-200 transition-colors">Upload</button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Profile Details */}
            <div className="bg-neutral-900/30 border border-neutral-800 rounded-lg p-4 space-y-4">
                <h3 className="text-sm font-medium text-white">Profile Details</h3>
                <form action={updateProfile} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-wider text-neutral-500 font-mono">Username</label>
                            <input type="text" name="username" defaultValue={profile?.username || ''} className="w-full bg-black border border-neutral-800 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-white transition-colors" required />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-wider text-neutral-500 font-mono">Full Name</label>
                            <input type="text" name="full_name" defaultValue={profile?.full_name || ''} className="w-full bg-black border border-neutral-800 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <button type="submit" className="bg-white text-black px-4 py-2 rounded text-xs font-medium hover:bg-neutral-200 transition-colors">Save Profile</button>
                    </div>
                </form>
            </div>

            {/* Account Security */}
            <div className="bg-neutral-900/30 border border-neutral-800 rounded-lg p-4 space-y-4">
                <h3 className="text-sm font-medium text-white">Account Security</h3>
                <form action={updateAccount} className="space-y-4">
                    <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-neutral-500 font-mono">Email Address</label>
                        <input type="email" name="email" defaultValue={user.email} className="w-full bg-black border border-neutral-800 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-neutral-500 font-mono">New Password</label>
                        <input type="password" name="password" placeholder="Leave blank to keep current" className="w-full bg-black border border-neutral-800 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-white transition-colors" minLength={6} />
                    </div>
                    <div className="flex justify-end">
                        <button type="submit" className="bg-white text-black px-4 py-2 rounded text-xs font-medium hover:bg-neutral-200 transition-colors">Update Account</button>
                    </div>
                </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
