export function accountConfig(env) {
  const url = env.SUPABASE_URL?.trim()
  const key = env.SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url) ||
      !/^sb_publishable_[\w-]+$/.test(key)) return {ready:false}
  return {ready:true,url,key,google:env.QR_GOOGLE_LOGIN==='true',
    ...(env.QR_DYNAMIC_LINKS==='true'?{dynamic:true}:{})}
}

export default request => Response.json(request.method==='GET'?accountConfig(process.env):{},{
  status:request.method==='GET'?200:405,headers:{'Cache-Control':'no-store'}
})
