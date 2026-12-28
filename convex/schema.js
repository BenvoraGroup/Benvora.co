import {defineSchema,defineTable} from 'convex/server'
import {v} from 'convex/values'
import {fields,status} from './fields'

export default defineSchema({
  studioEvents:defineTable({actor:v.string(),operation:v.string(),allowed:v.boolean()}).index('by_actor',['actor']),
  studioAccess:defineTable({hash:v.string(),kind:v.union(v.literal('code'),v.literal('session')),expires:v.number()}),
  articles:defineTable({
    slug:v.string(), ...fields, published:v.boolean(),
    draft:v.optional(v.object(fields)), revision:v.optional(v.number())
  }).index('by_slug',['slug']).index('by_status',['published']),
  enquiries:defineTable({
    name:v.string(),email:v.string(),project_type:v.string(),
    project_description:v.string(),status,closedAt:v.optional(v.number()),retentionHold:v.optional(v.boolean())
  }).index("by_email",["email"]).index("by_status_closedAt",["status","closedAt"])
})
