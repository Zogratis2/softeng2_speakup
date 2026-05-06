import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
}

// ─── Chromium-compatible storage ─────────────────────────────────────────────
// Chromium (and all Chrome-based browsers) blocks third-party cookies and can
// partition localStorage in certain contexts, causing Supabase's default session
// persistence to silently fail.  Using a custom storage key scoped to this app
// avoids collisions, and pairing it with flowType: 'pkce' keeps everything in
// localStorage (no cookies needed).
const STORAGE_KEY = 'speakup-auth'

const customStorage = {
  getItem: (key) => {
    try { return window.localStorage.getItem(key) } catch { return null }
  },
  setItem: (key, value) => {
    try { window.localStorage.setItem(key, value) } catch { }
  },
  removeItem: (key) => {
    try { window.localStorage.removeItem(key) } catch { }
  },
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,   // reads the #access_token / ?code= after redirect
    flowType: 'pkce',           // PKCE is mandatory for Google OAuth in SPAs
    storageKey: STORAGE_KEY,
    storage: customStorage,
  },
})

{/*
// Sign in with Google OAuth
export const signInWithGoogle = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  })
  if (error) console.error('Google Sign-In Error:', error.message)
  return { data, error }
}
  */}

// Sign out the current user
export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  if (error) console.error('Sign-Out Error:', error.message)
  return { error }
}

// Get the currently logged-in session
export const getSession = async () => {
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error) console.error('Get Session Error:', error.message)
  return session
}

// Get the currently logged-in user's profile from the profiles table
export const getUserProfile = async (userId) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  if (error) console.error('Get Profile Error:', error.message)
  return { data, error }
}

// Listen for auth state changes (login/logout)
export const onAuthStateChange = (callback) => {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session)
  })
  return subscription
}