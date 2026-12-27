import {internalMutation} from './_generated/server'
import {v} from 'convex/values'

// No public query exposes contact details.
export const save=internalMutation({
  args:{name:v.string(),email:v.string(),project_type:v.string(),project_description:v.string()},
  handler:async ({db},data)=>{await db.insert('enquiries',{...data,status:'new'})}
})
