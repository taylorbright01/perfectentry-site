// CurrencyAI-approved entries from the same feed used by the Signals page.
const publicKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5tZnNxZ3F3amlocHVkaXFudXdoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAxNDEwNjcsImV4cCI6MjA5NTcxNzA2N30.oPpvWBgLhI95342peeBnkpPsKeu6ZI0a9dA2iKMTR9I';
export async function readSignals(config, account, symbol, tf) {
  if (config.requireMembership) {
    if (!config.accountApiUrl || !account.access?.signals) throw Error('Sign in with Signals access to show CurrencyAI entries.');
    return account.request('/signals');
  }
  const today = new Date();
  today.setUTCHours(0,0,0,0);
  const url = new URL('https://nmfsqgqwjihpudiqnuwh.supabase.co/rest/v1/public_signal_feed');
  url.search = new URLSearchParams({select:'*',sym:'eq.'+symbol,tf:'eq.'+tf,currency_ai_pass:'eq.true',created_at:'gte.'+today.toISOString(),order:'created_at.desc',limit:'500'});
  const rows = [];
  for (let offset=0; offset<2000; offset+=500) {
    url.searchParams.set('offset',offset);
    const response = await fetch(url,{headers:{apikey:publicKey,Authorization:'Bearer '+publicKey},signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error('CurrencyAI signal feed unavailable.');
    const page = await response.json(); rows.push(...page);
    if (page.length<500) break;
  }
  return rows;
}
export function entryMarkers(rows,symbol,tf,bars) {
  const times=new Set(bars.map(bar=>bar.time)),start=new Date();start.setUTCHours(0,0,0,0);
  return rows.flatMap(row=>{
    if(row.sym!==symbol || row.tf!==tf || row.currency_ai_pass!==true || !['buy','sell'].includes(row.dir))return [];
    const timestamp=Date.parse(row.b2s5_as_of||row.created_at),price=Number(row.entry);
    const seconds=tf==='1min'?60:300, time=Math.floor(timestamp/1000/seconds)*seconds;
    if(timestamp<start.getTime()||!times.has(time)||!(price>0))return [];
    const buy=row.dir==='buy';return [{time,price,text:buy?'AI Buy':'AI Sell',position:buy?'below':'above',color:buy?'#54cbbb':'#f49765'}];
  });
}
