import {login} from '../lib/owner.mjs'

export const config = {rateLimit:{action:'rate_limit',aggregateBy:['ip'],windowSize:60,windowLimit:8}}
export default request => login(request,process.env)
