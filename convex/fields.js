import {v} from 'convex/values'

export const fields={
  title:v.string(), summary:v.string(), label:v.string(),
  category:v.union(v.literal('Guides'),v.literal('How we built it'),v.literal('Company updates')),
  author:v.string(), date:v.string(), paragraphs:v.array(v.string()),
  image:v.optional(v.string()), alt:v.optional(v.string()), coverId:v.optional(v.id('_storage'))
}
export const status=v.union(v.literal('new'),v.literal('in progress'),v.literal('closed'))
