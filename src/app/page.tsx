import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'

export default async function Home() {
  const supabase = await createClient()

  // Fetch the primary profile (limit 1 for single user mode)
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url')
    .limit(1)
    .single()

  if (!profile) {
    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center">
            <div className="text-center space-y-4">
                <p className="text-neutral-500">No profile found.</p>
                <a href="/register" className="text-white hover:underline">Create your profile</a>
            </div>
        </div>
    )
  }

  // Fetch folders
  const { data: folders } = await supabase
    .from('folders')
    .select('*')
    .eq('user_id', profile.id)
    .order('position', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })

  // Fetch links
  const { data: links } = await supabase
    .from('links')
    .select('*')
    .eq('user_id', profile.id)
    .order('position', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })

  // Group links by folder
  const linksByFolder: Record<string, typeof links> = {}
  const rootLinks: typeof links = []

  links?.forEach(link => {
    if (link.folder_id) {
      if (!linksByFolder[link.folder_id]) {
        linksByFolder[link.folder_id] = []
      }
      linksByFolder[link.folder_id].push(link)
    } else {
      rootLinks.push(link)
    }
  })

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center py-20 px-4 sm:px-6 lg:px-8 relative font-sans selection:bg-white selection:text-black">
      <div className="w-full max-w-md space-y-10 text-center">
        <div className="flex flex-col items-center">
          {profile.avatar_url ? (
            <img
              className="h-24 w-24 rounded-full border border-neutral-800 object-cover"
              src={profile.avatar_url}
              alt={profile.full_name || profile.username}
            />
          ) : (
            <div className="h-24 w-24 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-3xl font-medium text-white">
              {(profile.full_name || profile.username || '?').charAt(0).toUpperCase()}
            </div>
          )}
          <h2 className="mt-6 text-2xl font-medium tracking-tight text-white">
            {profile.full_name || `@${profile.username}`}
          </h2>
          <p className="mt-1 text-sm text-neutral-500 font-mono">
            @{profile.username}
          </p>
        </div>
        
        <div className="space-y-4 w-full">
            {/* Folders */}
            {folders?.map((folder) => (
                <details key={folder.id} className="group/folder border border-neutral-800 rounded-lg overflow-hidden bg-neutral-900/10 open:bg-neutral-900/20 transition-all">
                    <summary className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-neutral-900/30 transition-colors list-none select-none">
                        <div className="flex items-center gap-3">
                            <span className="text-neutral-500 text-xs transform transition-transform group-open/folder:rotate-90">▶</span>
                            <h3 className="text-sm font-medium text-white tracking-wide">{folder.title}</h3>
                        </div>
                        <span className="text-xs text-neutral-600 font-mono">{linksByFolder[folder.id]?.length || 0}</span>
                    </summary>
                    <ul className="space-y-2 p-3 border-t border-neutral-800/50">
                        {linksByFolder[folder.id]?.map((link) => (
                            <li key={link.id}>
                                <a
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group block w-full bg-black/40 hover:bg-white hover:text-black border border-neutral-800 hover:border-white rounded px-4 py-3 text-sm font-medium transition-all duration-200"
                                >
                                    <div className="flex items-center justify-between">
                                    <span>{link.title}</span>
                                    <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs">↗</span>
                                    </div>
                                </a>
                            </li>
                        ))}
                        {!linksByFolder[folder.id]?.length && (
                            <li className="text-neutral-600 text-xs font-mono italic text-center py-2">
                                Empty folder
                            </li>
                        )}
                    </ul>
                </details>
            ))}

            {/* Root Links */}
            {rootLinks.length > 0 && (
                <div className="space-y-3 pt-4">
                     {folders && folders.length > 0 && <div className="flex items-center gap-2 px-1"><div className="h-px bg-neutral-800 flex-1"></div><span className="text-xs font-mono text-neutral-600 uppercase tracking-widest">Links</span><div className="h-px bg-neutral-800 flex-1"></div></div>}
                    <ul className="space-y-3">
                        {rootLinks.map((link) => (
                            <li key={link.id}>
                            <a
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group block w-full bg-neutral-900/30 hover:bg-white hover:text-black border border-neutral-800 hover:border-white rounded px-4 py-3 text-sm font-medium transition-all duration-200"
                            >
                                <div className="flex items-center justify-between">
                                <span>{link.title}</span>
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs">↗</span>
                                </div>
                            </a>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {links?.length === 0 && (
                <p className="text-neutral-600 text-sm font-mono">
                    No links available.
                </p>
            )}
        </div>
        
        <div className="mt-12 flex justify-center gap-4">
            <a href="/dashboard" className="text-xs text-neutral-600 hover:text-white transition-colors font-mono">
                Admin
            </a>
        </div>
      </div>
    </div>
  )
}
