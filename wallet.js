

const el = id => document.getElementById(id)
const dialog = el('wallet')
const note = el('walletNote')
const endpoint = '/.netlify/functions/credits'
let auth, user, balance, sequence = 0, timer
export const hasCredits = () => !!user && balance > 0
export function openWallet() {
  if (!dialog.open) dialog.showModal()
  if (auth) refreshWallet()
}
function draw() {
  el('creditButton').textContent = !user ? 'AI credits' : balance == null ? 'Account' : balance+' credit'+(balance===1?'':'s')+' +'
  el('accountEmail').textContent = user ? user.email : ''
  el('loginOptions').hidden = !auth || !!user
  el('purchase').hidden = !!auth && !user
  el('purchase').disabled = !auth || !user || balance == null
  el('logout').hidden = !user
  el('balance').textContent = user && balance != null ? balance+' credits available' : 'AI credits'
}
export async function token() {
  const session = (await auth.getSession()).data.session
  if (!session || session.user.id !== user?.id) throw Error('Sign in again to continue.')
  return session.access_token
}
async function request(method) {
  const res = await fetch(endpoint,{method,cache:'no-store',headers:{Authorization:'Bearer '+await token()}})
  if (!res.ok) throw Error(res.status===401?'Please sign in again.':'Credit service unavailable. Please try again.')
  return res.json()
}
export async function refreshWallet() {
  if (!auth) return
  const id = ++sequence
  const session = (await auth.getSession()).data.session
  if (id !== sequence) return
  if (session?.user.id !== user?.id) {
    balance = null
    note.textContent = ''
  }
  user = session?.user
  draw()
  if (!user) return
  try {
    const result = await request('GET')
    if (id !== sequence) return
    balance = result.balance
    draw()
  } catch (e) {
    if (id !== sequence) return
    balance = null
    draw()
    note.textContent = e.message
  }
}
function watchPayment(start) {
  clearInterval(timer)
  let attempts = 0
  timer = setInterval(async()=>{
    await refreshWallet()
    if (!user || balance > start || ++attempts >= 40) {
      clearInterval(timer)
      timer = null
      note.textContent = !user ? '' : balance>start ? 'Credits added. You can close this window.' : 'Reopen AI credits to check your balance.'
    }
  },3000)
}
function action(id,fn) {
  el(id).onclick = async()=>{
    el(id).disabled = true
    note.textContent = ''
    try { await fn() }
    catch(e) { note.textContent = e.message }
    finally { el(id).disabled = false }
  }
}
function popup() {
  const tab = window.open('about:blank','_blank')
  if (!tab) throw Error('Allow a new tab to continue. Your design stays here.')
  tab.opener = null
  return tab
}
action('googleLogin',async()=>{
  const tab = popup()
  try {
    const {data,error} = await auth.signInWithOAuth({provider:'google',options:{
      redirectTo:location.origin+'/?login=return#art',skipBrowserRedirect:true
    }})
    if (error) throw error
    tab.location.replace(data.url)
  } catch(e) {tab.close();throw e}
})
action('sendOtp',async()=>{
  const email = el('loginEmail')
  if (!email.reportValidity()) return
  const {error} = await auth.signInWithOtp({email:email.value.trim()})
  if (error) throw error
  el('verifyRow').hidden = false
  el('otp').focus()
  note.textContent = 'Enter the code sent to your email.'
})
action('verifyOtp',async()=>{
  const {error} = await auth.verifyOtp({email:el('loginEmail').value.trim(),token:el('otp').value.trim(),type:'email'})
  if (error) throw error
  el('otp').value = ''
  el('verifyRow').hidden = true
  await refreshWallet()
})
action('purchase',async()=>{
  if (timer) { clearInterval(timer); timer = null }
  const tab = popup()
  try {
    const {url} = await request('POST')
    if (new URL(url).origin !== 'https://checkout.stripe.com') throw Error('Checkout unavailable.')
    tab.location.replace(url)
    note.textContent = 'Complete your payment in the Stripe tab.'
    watchPayment(balance)
  } catch(e) {tab.close();throw e}
})
action('logout',async()=>{
  const {error} = await auth.signOut({scope:'local'})
  if (error) throw error
  el('loginEmail').value = ''
  await refreshWallet()
})
export async function configureWallet(config) {
  if (!config?.paid) {
    note.textContent = config?.local
      ? 'Local mode uses your own OpenAI API key. No credits are needed here.'
      : 'Preview only. Sign-in and purchases are available on the configured website.'
    draw()
    return
  }
  if (!config.ready) {
    note.textContent = 'Purchases are unavailable here. Local editing is free.'
    draw()
    return
  }
  el('googleLogin').hidden = !config.google
  el('testNotice').hidden = !config.sandbox
  if (!auth) {
    note.textContent = ''
    const {createClient} = await import('@supabase/supabase-js')
    auth ??= createClient(config.url,config.key,{auth:{flowType:'pkce'}}).auth
    auth.onAuthStateChange(()=>setTimeout(refreshWallet,0))
    window.addEventListener('focus',refreshWallet)
  }
  await refreshWallet()
  const params = new URLSearchParams(location.search)
  if (params.has('checkout') || params.has('login')) {
    history.replaceState(null,'','/#art')
    openWallet()
    note.textContent = params.has('login') ? (user?'Signed in. Return to your original tab.':'Sign-in incomplete. Please try again.') :
      params.get('checkout')==='cancel' ? 'Checkout cancelled. Return to your original tab.' :
      'Return to your original tab. Credits appear after payment confirmation.'
  }
}
