import {defineApp} from 'convex/server'
import {v} from 'convex/values'
export default defineApp({env:{BENVORA_ALLOWED_ORIGINS:v.optional(v.string()),FOUNDER_ONE:v.optional(v.string()),FOUNDER_TWO:v.optional(v.string()),BENVORA_INTAKE_KEY:v.optional(v.string())}})
