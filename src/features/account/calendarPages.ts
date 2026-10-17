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
