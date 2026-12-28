import {internalMutation,internalQuery} from './_generated/server'
import {paginationOptsValidator} from 'convex/server'
import {v} from 'convex/values'
import {fields,status} from './fields'

export const browse=internalQuery({
  args:{table:v.union(v.literal('articles'),v.literal('enquiries')),paginationOpts:paginationOptsValidator},
  handler:async({db,storage},{table,paginationOpts})=>{
    const result=await db.query(table).order('desc').paginate(paginationOpts)
    if(table==='enquiries')return result
    result.page=await Promise.all(result.page.map(async row=>{
      const {draft,...saved}=row
      const item={...saved,...draft,hasDraft:!!draft}
      if(item.coverId)item.previewUrl=await storage.getUrl(item.coverId)
      return item
    }))
    return result
  }
})

export const changeStatus=internalMutation({
  args:{id:v.id('enquiries'),status},
  handler:async({db},{id,status})=>{
    const row=await db.get(id)
    if(!row)throw Error('Enquiry not found')
    // Preserve the original closure date on repeated status updates.
    await db.patch(id,{status,closedAt:status==='closed'?(row.closedAt??Date.now()):undefined})
  }
})

export const save=internalMutation({
  args:{confirmMissingCover:v.optional(v.boolean()),slug:v.string(),revision:v.number(),mode:v.union(v.literal('draft'),v.literal('publish'),v.literal('unpublish')),data:v.object(fields)},
  handler:async({db},{slug,revision,mode,data,confirmMissingCover})=>{
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||slug.length>120)return {error:'Use a short URL with letters, digits and hyphens.'}
    const row=await db.query('articles').withIndex('by_slug',q=>q.eq('slug',slug)).unique()
    if((row?(row.revision??0):-1)!==revision)return {error:'That URL already exists or another edit was saved. Reopen the current article.'}
    const next=revision+1
    if(mode==='unpublish'){
      if(!row?.published)return {error:'This article is already private.'}
      await db.patch('articles',row._id,{published:false,revision:next})
      return {revision:next}
    }
    // Journal supports plain text only. Retain output escaping as a second layer.
    if([data.title,data.author,data.summary,data.label,data.alt,data.date,...data.paragraphs].some(value=>value && /<\/?[a-z!]|[\u0000-\u0008]/i.test(value)))return {error:'Use plain text only.'}
    if(!data.title.trim()||data.title.length>180||data.summary.length>500||JSON.stringify(data).length>80000)
      return {error:'Check the title, summary and article length.'}
    if(data.image&&!/^\/vendor\/[\w.-]+$/.test(data.image))return {error:'Choose a local cover or upload an image.'}
    if(mode==='publish'&&(!data.summary.trim()||!data.author.trim()||!data.paragraphs.some(p=>p.trim())||
      !Number.isFinite(Date.parse(data.date))))
      return {error:'Add the summary, author, date and article body before publishing.'}
    // Require explicit approval for this publication only, never store it on the article.
    if(mode==='publish'&&!confirmMissingCover&&(!(data.image||data.coverId)||!data.alt?.trim()))
      return {error:'Confirm publication without a cover or image description.'}
    // A draft never replaces an existing public snapshot until Publish is chosen.
    if(row&&mode==='draft')await db.patch('articles',row._id,{draft:data,revision:next})
    else {
      const record={...data,slug,published:mode==='publish',revision:next}
      if(row)await db.replace('articles',row._id,record)
      else await db.insert('articles',record)
    }
    return {revision:next}
  }
})

export const deleteDraft=internalMutation({
  args:{id:v.id('articles'),revision:v.number()},
  handler:async({db},{id,revision})=>{
    const row=await db.get(id)
    // Never delete a live article or overwrite a newer editor's work.
    if(!row||row.published||(row.revision??0)!==revision)
      return {error:'Only an unchanged unpublished draft can be deleted. Reopen the article.'}
    await db.delete(id)
    return {deleted:true}
  }
})
