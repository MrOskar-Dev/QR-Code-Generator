import {domainToUnicode} from 'node:url'

// Reference names for comparison only. A match never establishes ownership or safety.
const references=['makeitqr.com','paypal.com','google.com','microsoft.com','apple.com','amazon.com']
const similar=new Map(Object.entries({
  '0':'o','1':'l','3':'e','4':'a','5':'s','а':'a','е':'e','і':'i','ј':'j',
  'к':'k','м':'m','о':'o','р':'p','с':'c','т':'t','х':'x','у':'y','ӏ':'l',
  'α':'a','ο':'o','ρ':'p','ι':'i','ⅼ':'l'
}))
// Deliberately limited to whole labels. Avoid fuzzy matching ordinary business names.
function shape(label){
  return Array.from(label,c=>similar.get(c)??c).join('').replaceAll('i','l').replaceAll('rn','m')
}

export function domainWarning(url){
  const host=url.hostname
  const labels=domainToUnicode(host).split('.')
  for(const reference of references){
    if(host===reference || host.endsWith('.'+reference)) continue
    const name=reference.split('.')[0]
    for(let i=0;i<labels.length-1;i++){
      const label=labels[i]
      if(label!==name && shape(label)===shape(name)) return reference
      // An entire reference embedded before a different domain suffix.
      if(label===name && labels[i+1]==='com' && i+2<labels.length &&
          !/^[a-z]{2}$/.test(labels.slice(i+2).join('.'))) return reference
      if(label===name+'-login' || label==='login-'+name || label===name+'-verify' ||
         label==='verify-'+name) return reference
    }
  }
  return null
}
