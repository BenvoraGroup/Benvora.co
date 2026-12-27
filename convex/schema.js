import {defineSchema,defineTable} from 'convex/server'
import {v} from 'convex/values'
import {fields,status} from './fields'

export default defineSchema({
  articles:defineTable({
    slug:v.string(), ...fields, published:v.boolean(),
    draft:v.optional(v.object(fields)), revision:v.optional(v.number())
  }).index('by_slug',['slug']).index('by_status',['published']),
  enquiries:defineTable({
    name:v.string(),email:v.string(),project_type:v.string(),
    project_description:v.string(),status
  }).index("by_email",["email"])
})
