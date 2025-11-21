
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { signOut, addLink, deleteLink, updateLink, createFolder, deleteFolder, reorderFolder, reorderLink, updateProfile, updateAvatar, updateAccount } from './actions'

export default async function Dashboard() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch user profile to get username
  const { data: profile } = await supabase
    .from('profiles')
    .select('username, full_name, avatar_url')
    .eq('id', user.id)
    .single()

  // Fetch folders
  const { data: folders } = await supabase
    .from('folders')
    .select('*')
    .eq('user_id', user.id)
    .order('position', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })

  // Fetch links
  const { data: links } = await supabase
    .from('links')
    .select('*')
    .eq('user_id', user.id)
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
      linksByFolder[link.folder_id]!.push(link)
    } else {
      rootLinks.push(link)
    }
  })

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-white selection:text-black">
      <nav className="border-b border-neutral-800 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14 items-center">
            <a href="/" className="flex items-center gap-4 hover:opacity-80 transition-opacity">
              <img src="/logo.png" alt="Links Logo" className="h-8 w-8 rounded-full border border-neutral-800" />
              <span className="font-medium text-sm tracking-tight">Links</span>
            </a>
            <div className="flex items-center gap-4">
              <span className="text-neutral-500 text-xs font-mono">
                {profile?.username || user.email}
              </span>
              <a href="/dashboard/settings" className="text-xs font-medium text-neutral-400 hover:text-white transition-colors">
                Settings
              </a>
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
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              Manage your links and folders. <a href="/" target="_blank" className="text-white hover:underline underline-offset-4 decoration-neutral-700">View Profile ↗</a>
            </p>
          </div>

          {/* Create Folder Form */}
          <div className="space-y-4">
            <h2 className="text-sm font-medium text-neutral-400 uppercase tracking-wider">Folders</h2>
            <form action={createFolder} className="flex gap-2">
              <input
                type="text"
                name="title"
                className="flex-1 bg-neutral-900/50 border border-neutral-800 rounded px-3 py-2 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors"
                placeholder="New Folder Name"
                required
              />
              <button
                type="submit"
                className="bg-neutral-800 text-white px-4 py-2 rounded text-sm font-medium hover:bg-neutral-700 transition-colors whitespace-nowrap"
              >
                Create Folder
              </button>
            </form>

            {/* Folders List */}
            <div className="space-y-6">
              {folders?.map((folder) => (
                <details key={folder.id} className="group/folder border border-neutral-800 rounded-lg overflow-hidden open:bg-neutral-900/10">
                  <summary className="bg-neutral-900/30 px-4 py-3 flex items-center justify-between border-b border-neutral-800 cursor-pointer hover:bg-neutral-900/50 transition-colors list-none">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="text-neutral-500 transform transition-transform group-open/folder:rotate-90">▶</span>
                        <h3 className="text-sm font-medium text-white truncate">{folder.title}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <form action={reorderFolder}>
                          <input type="hidden" name="id" value={folder.id} />
                          <input type="hidden" name="direction" value="up" />
                          <button
                            type="submit"
                            className="text-[10px] px-2 py-1 rounded border border-transparent text-neutral-500 hover:text-white hover:border-neutral-700 transition-colors"
                            aria-label="Move folder up"
                          >
                            ↑
                          </button>
                        </form>
                        <form action={reorderFolder}>
                          <input type="hidden" name="id" value={folder.id} />
                          <input type="hidden" name="direction" value="down" />
                          <button
                            type="submit"
                            className="text-[10px] px-2 py-1 rounded border border-transparent text-neutral-500 hover:text-white hover:border-neutral-700 transition-colors"
                            aria-label="Move folder down"
                          >
                            ↓
                          </button>
                        </form>
                      </div>
                      <form action={deleteFolder}>
                        <input type="hidden" name="id" value={folder.id} />
                        <button className="text-xs text-neutral-500 hover:text-red-400 transition-colors">Delete Folder</button>
                      </form>
                    </div>
                  </summary>
                  
                  <div className="p-4 space-y-4 bg-black border-t border-neutral-800">
                    {/* Add Link to Folder Form */}
                    <form action={addLink} className="flex flex-col sm:flex-row gap-2">
                      <input type="hidden" name="folder_id" value={folder.id} />
                      <input
                        type="text"
                        name="title"
                        className="flex-1 bg-black border border-neutral-800 rounded px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors"
                        placeholder="Link Title"
                        required
                      />
                      <input
                        type="url"
                        name="url"
                        className="flex-[2] bg-black border border-neutral-800 rounded px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors"
                        placeholder="URL"
                        required
                      />
                      <button
                        type="submit"
                        className="bg-white text-black px-3 py-2 rounded text-xs font-medium hover:bg-neutral-200 transition-colors whitespace-nowrap"
                      >
                        Add
                      </button>
                    </form>

                    {/* Links in Folder */}
                    <div className="space-y-2">
                      {linksByFolder[folder.id]?.map((link) => (
                        <details key={link.id} className="group/link border border-neutral-800 rounded overflow-hidden bg-neutral-900/20 open:bg-neutral-900/40 transition-colors">
                            <summary className="flex items-center justify-between p-3 cursor-pointer list-none select-none gap-3">
                                <div className="flex flex-col min-w-0 mr-4">
                                    <span className="text-sm font-medium text-white truncate">{link.title}</span>
                                    <span className="text-xs text-neutral-500 truncate font-mono">{link.url}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <div className="flex items-center gap-1">
                                    <form action={reorderLink}>
                                      <input type="hidden" name="id" value={link.id} />
                                      <input type="hidden" name="folder_id" value={folder.id} />
                                      <input type="hidden" name="direction" value="up" />
                                      <button
                                        type="submit"
                                        className="text-[10px] px-2 py-1 rounded border border-transparent text-neutral-500 hover:text-white hover:border-neutral-700 transition-colors"
                                        aria-label="Move link up"
                                      >
                                        ↑
                                      </button>
                                    </form>
                                    <form action={reorderLink}>
                                      <input type="hidden" name="id" value={link.id} />
                                      <input type="hidden" name="folder_id" value={folder.id} />
                                      <input type="hidden" name="direction" value="down" />
                                      <button
                                        type="submit"
                                        className="text-[10px] px-2 py-1 rounded border border-transparent text-neutral-500 hover:text-white hover:border-neutral-700 transition-colors"
                                        aria-label="Move link down"
                                      >
                                        ↓
                                      </button>
                                    </form>
                                  </div>
                                  <div className="text-neutral-500 hover:text-white transition-colors px-2">
                                      <span className="block group-open/link:hidden">✎</span>
                                      <span className="hidden group-open/link:block">✕</span>
                                  </div>
                                </div>
                            </summary>
                            
                            <div className="p-3 border-t border-neutral-800 bg-black">
                                <form action={updateLink} className="flex flex-col gap-3">
                                    <input type="hidden" name="id" value={link.id} />
                                    <div className="space-y-1">
                                        <label className="text-[10px] uppercase tracking-wider text-neutral-500 font-mono">Title</label>
                                        <input type="text" name="title" defaultValue={link.title} className="w-full bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] uppercase tracking-wider text-neutral-500 font-mono">URL</label>
                                        <input type="url" name="url" defaultValue={link.url} className="w-full bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                                    </div>
                                    <div className="flex items-center justify-between pt-2">
                                        <button formAction={deleteLink} className="text-xs text-red-400 hover:text-red-300 transition-colors">
                                            Delete Link
                                        </button>
                                        <button type="submit" className="bg-white text-black text-xs px-3 py-1.5 rounded font-medium hover:bg-neutral-200 transition-colors">
                                            Save Changes
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </details>
                      ))}
                      {!linksByFolder[folder.id]?.length && (
                          <p className="text-xs text-neutral-600 text-center py-2">Empty folder</p>
                      )}
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </div>

          <hr className="border-neutral-800" />

          {/* Root Links */}
          <div className="space-y-4">
            <h2 className="text-sm font-medium text-neutral-400 uppercase tracking-wider">Uncategorized Links</h2>
            
            {/* Add Root Link Form */}
            <div className="bg-neutral-900/50 border border-neutral-800 rounded-lg p-1">
                <form action={addLink} className="flex flex-col sm:flex-row gap-2 p-2">
                <input
                    type="text"
                    name="title"
                    className="flex-1 bg-black border border-neutral-800 rounded px-3 py-2 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors"
                    placeholder="Title"
                    required
                />
                <input
                    type="url"
                    name="url"
                    className="flex-[2] bg-black border border-neutral-800 rounded px-3 py-2 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors"
                    placeholder="URL (https://...)"
                    required
                />
                <button
                    type="submit"
                    className="bg-white text-black px-4 py-2 rounded text-sm font-medium hover:bg-neutral-200 transition-colors whitespace-nowrap"
                >
                    Add Link
                </button>
                </form>
            </div>

            {/* Root Links List */}
            <div className="space-y-2">
                {rootLinks?.map((link) => (
                <details key={link.id} className="group/link border border-neutral-800 rounded-lg overflow-hidden bg-black hover:border-neutral-600 transition-colors open:border-neutral-600">
                    <summary className="flex items-center justify-between p-4 cursor-pointer list-none select-none gap-3">
                      <div className="flex flex-col min-w-0 mr-4">
                          <span className="text-sm font-medium text-white truncate">{link.title}</span>
                          <span className="text-xs text-neutral-500 truncate font-mono">{link.url}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <form action={reorderLink}>
                            <input type="hidden" name="id" value={link.id} />
                            <input type="hidden" name="folder_id" value="" />
                            <input type="hidden" name="direction" value="up" />
                            <button
                              type="submit"
                              className="text-[10px] px-2 py-1 rounded border border-transparent text-neutral-500 hover:text-white hover:border-neutral-700 transition-colors"
                              aria-label="Move link up"
                            >
                              ↑
                            </button>
                          </form>
                          <form action={reorderLink}>
                            <input type="hidden" name="id" value={link.id} />
                            <input type="hidden" name="folder_id" value="" />
                            <input type="hidden" name="direction" value="down" />
                            <button
                              type="submit"
                              className="text-[10px] px-2 py-1 rounded border border-transparent text-neutral-500 hover:text-white hover:border-neutral-700 transition-colors"
                              aria-label="Move link down"
                            >
                              ↓
                            </button>
                          </form>
                        </div>
                        <div className="text-neutral-500 hover:text-white transition-colors px-2">
                            <span className="block group-open/link:hidden">✎</span>
                            <span className="hidden group-open/link:block">✕</span>
                        </div>
                      </div>
                  </summary>
                    
                    <div className="p-4 border-t border-neutral-800 bg-neutral-900/30">
                        <form action={updateLink} className="flex flex-col gap-4">
                            <input type="hidden" name="id" value={link.id} />
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase tracking-wider text-neutral-500 font-mono">Title</label>
                                <input type="text" name="title" defaultValue={link.title} className="w-full bg-black border border-neutral-800 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase tracking-wider text-neutral-500 font-mono">URL</label>
                                <input type="url" name="url" defaultValue={link.url} className="w-full bg-black border border-neutral-800 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-white transition-colors" />
                            </div>
                            <div className="flex items-center justify-between pt-2">
                                <button formAction={deleteLink} className="text-xs text-red-400 hover:text-red-300 transition-colors">
                                    Delete Link
                                </button>
                                <button type="submit" className="bg-white text-black text-xs px-4 py-2 rounded font-medium hover:bg-neutral-200 transition-colors">
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </details>
                ))}
                {rootLinks?.length === 0 && (
                    <div className="text-center py-8 border border-dashed border-neutral-800 rounded-lg">
                        <p className="text-neutral-500 text-sm">No uncategorized links.</p>
                    </div>
                )}
            </div>
          </div>

        </div>
      </main>
    </div>
  )
}
