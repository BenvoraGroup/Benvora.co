import {query,internalMutation} from './_generated/server'
import {articles} from '../articles.mjs'

// Seeding is additive. Running setup again must never overwrite editorial changes.
export const seed=internalMutation({
  args:{},
  handler:async ({db})=>{
    let inserted=0
    for(const article of articles){
      const existing=await db.query('articles').withIndex('by_slug',q=>q.eq('slug',article.slug)).first()
      if(existing)continue
      await db.insert('articles',{author:'Benvora',...article,published:true})
      inserted++
    }
    return inserted
  }
})

// Apply publication status before resolving files or returning any content.
export const list=query({
  args:{},
  handler:async ({db,storage})=>{
    const rows=await db.query('articles').withIndex('by_status',q=>q.eq('published',true)).collect()
    return Promise.all(rows.map(async ({_id,_creationTime,coverId,published,draft,revision,...article})=>({
      ...article,image:coverId?await storage.getUrl(coverId):article.image??null
    })))
  }
})
