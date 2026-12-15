import axios from 'axios';
export async function fetchCalendarPages(range:{startStr:string;endStr:string},params:Record<string,unknown>={},signal?:AbortSignal) {
  const events:any[]=[];let cursor:string|undefined;
  for(let page=0;page<10;page++) {
    const response=await axios.get('/api/v1/jobs/calendar',{params:{...params,from:range.startStr,through:range.endStr,limit:200,cursor},signal,headers:sessionStorage.getItem('crm_access_token')?{Authorization:'Bearer '+sessionStorage.getItem('crm_access_token')}:undefined});
    events.push(...response.data);
    if(String(response.headers['x-has-more'])!=='true')return events;
    const next=response.headers['x-next-cursor'];
    if(!next||next===cursor)throw new Error('The calendar could not load its next page. Please refresh.');
    cursor=next;
  }
  throw new Error('Too many appointments to display. Choose a week or day view.');
}

// Feature #24: visits the customer's recurring service plan will produce but that are not booked yet.
export async function fetchProjectedVisits(range:{startStr:string;endStr:string},signal?:AbortSignal) {
  const token=sessionStorage.getItem('crm_access_token');
  const response=await axios.get('/api/v1/visit-calendar/projected',{params:{from:range.startStr,through:range.endStr},signal,headers:token?{Authorization:'Bearer '+token}:undefined});
  return Array.isArray(response.data)?response.data:[];
}

export interface NextVisit { start: Date; projected: boolean; title: string }

/** The next upcoming visit, booked visits first when two fall on the same day. */
export function nextVisit(events:any[],now:Date=new Date()):NextVisit|null {
  const upcoming=events
    .filter(e=>e?.start&&(e.status==='scheduled'||e.status==='draft'||e.status==='in_progress'||e.status==='projected'))
    .map(e=>({start:e.allDay?new Date(String(e.start).slice(0,10)+'T12:00:00'):new Date(e.start),projected:e.status==='projected',title:String(e.title||'')}))
    .filter(v=>!Number.isNaN(v.start.getTime())&&(v.projected?v.start.toDateString()===now.toDateString()||v.start>now:v.start>now||v.start.toDateString()===now.toDateString()))
    .sort((a,b)=>a.start.getTime()-b.start.getTime()||Number(a.projected)-Number(b.projected));
  return upcoming[0]||null;
}

/** "today", "tomorrow" or "in N days", by calendar day in the customer's own time zone. */
export function countdown(start:Date,now:Date=new Date()):string {
  const day=(d:Date)=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
  const days=Math.round((day(start)-day(now))/864e5);
  return days<=0?'today':days===1?'tomorrow':`in ${days} days`;
}
