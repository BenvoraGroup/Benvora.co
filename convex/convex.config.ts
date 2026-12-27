import {defineApp} from 'convex/server'
import {v} from 'convex/values'
export default defineApp({env:{BENVORA_ADMIN_KEY:v.optional(v.string()),BENVORA_INTAKE_KEY:v.optional(v.string())}})
