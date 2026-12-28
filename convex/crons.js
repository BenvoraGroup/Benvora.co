import {cronJobs} from 'convex/server'
import {internal} from './_generated/api'

const crons=cronJobs()
crons.daily('Remove closed enquiries after 90 days',{hourUTC:3,minuteUTC:23},internal.retention.purgeClosed)
export default crons
