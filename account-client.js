let client
export function accountClient(config) {
  client ??= import('@supabase/supabase-js').then(({createClient})=>
    createClient(config.url,config.key,{auth:{flowType:'pkce',detectSessionInUrl:true}})
  ).catch(error=>{client=null;throw error})
  return client
}
