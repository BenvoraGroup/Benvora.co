import { articles } from '../articles.mjs'
// Used only by the local build test. Production builds call Convex directly.
globalThis.fetch=async()=>Response.json({status:'success',
  value:articles.map(a=>({...a,author:'Benvora'}))})
