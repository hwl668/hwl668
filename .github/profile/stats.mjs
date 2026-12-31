import { icons } from './icons.mjs';
import { login } from './public-data.mjs';

// Count each public PR target once, across every PR state. The personal
// project list already excludes forks, private repos and this profile.
export async function projectStars(data, get) {
  const projects = new Map();
  function add(name, stars) {
    if (!Number.isSafeInteger(stars) || stars < 0) throw Error('Invalid star count for '+name);
    projects.set(name.toLowerCase(),stars);
  }
  for (const r of data.repos) add(login+'/'+r.name,r.stars);
  const targets = new Set([...data.merged,...data.integrated,...data.open,...data.closed]
    .map(p=>p.repo.toLowerCase()));
  const names = [...targets];
  for (let i=0; i<names.length; i+=4) {
    const batch = await Promise.all(names.slice(i,i+4).map(name=>get('repos/'+name)));
    for (const r of batch) {
      if (r.private!==false || !r.full_name) throw Error('Expected a public repository');
      // Use the canonical name returned by GitHub after transfers or renames.
      add(r.full_name,r.stargazers_count);
    }
  }
  return [...projects.values()].reduce((sum,n)=>sum+n,0);
}

// Reuse the other public counters and the original rank ring. Never copy
// third-party markup into the generated files or use the upstream star count.
export function readCounters(svg) {
  const desc=svg.match(/<desc\b[^>]*>([^<]+)<\/desc>/)?.[1];
  const values=desc?.match(/Total Commits \(1y\): ([\d,]+), Total PRs: ([\d,]+), Total Issues: ([\d,]+), Contributed to \(last year\): ([\d,]+)/);
  const offsets=[...svg.matchAll(/stroke-dashoffset(?:="|:\s*)([\d.]+)/g)];
  const offset=Number(offsets.at(-1)?.[1]);
  if (!svg.toLowerCase().includes('hwl668') || !values || !(offset>=0 && offset<=252))
    throw Error('Unexpected public stats response');
  const [commits,prs,issues,contributedTo]=values.slice(1).map(n=>Number(n.replaceAll(',','')));
  return {commits,prs,issues,contributedTo,offset};
}

export async function publicCounters(url) {
  const res=await fetch(url,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!res.ok || !res.headers.get('content-type')?.includes('image/svg+xml')) throw Error('Stats unavailable');
  return readCounters(await res.text());
}

// Layout and Octicons adapted from GitHub Readme Stats Fast. See NOTICES.txt.
export function statsPanel({stars,commits,prs,issues,contributedTo,offset},dark=false) {
  const [bg,border,blue,icon,ink] = dark
    ? ['#0d1117','#373e47','#58a6ff','#1f6feb','#c3d1d9']
    : ['#fffefe','#e4e2e2','#2f80ed','#4c71f2','#434d58'];
  const rows=[
    ['star','Total stars earned',stars],
    ['history','Total Commits (1y)',commits],
    ['pull','Total PRs',prs],
    ['issue','Total Issues',issues],
    ['repo','Contributed to (last year)',contributedTo]
  ];
  if (!Number.isFinite(offset) || offset<0 || offset>252 ||
      rows.some(([,,v])=>!Number.isSafeInteger(v)||v<0)) throw Error('Incomplete stats');
  const number=n=>n.toLocaleString('en-US');
  const desc=rows.map(([,key,n])=>key+': '+number(n)).join(', ');
  const heading=login.toUpperCase()+"'s GitHub Stats";
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="467" height="195" viewBox="0 0 467 195" role="img" aria-labelledby="title desc">',
    '<title id="title">'+heading+'</title><desc id="desc">'+desc+'</desc>',
    '<rect x=".5" y=".5" width="466" height="194" rx="4.5" fill="'+bg+'" stroke="'+border+'"/>',
    '<g font-family="Segoe UI, Ubuntu, Helvetica Neue, Arial, sans-serif" font-weight="700" font-size="14" fill="'+ink+'">',
    '<text x="25" y="35" font-size="18" font-weight="600" fill="'+blue+'">'+heading+'</text>',
    ...rows.map(([id,key,value],i)=>
      '<g transform="translate(25 '+(55+i*25)+')"><path fill="'+icon+'" fill-rule="evenodd" d="'+icons[id]+'"/>'+
      '<text x="25" y="12.5">'+key+':</text><text x="219" y="12.5">'+number(value)+'</text></g>'),
    '<g transform="translate(380.5 110.5)">',
    '<g fill="none" stroke="'+blue+'" stroke-width="6"><circle r="40" opacity=".2"/>'+
    '<circle r="40" opacity=".8" transform="rotate(-90)" stroke-linecap="round" stroke-dasharray="250" stroke-dashoffset="'+offset.toFixed(2)+'"/></g>',
    '<path transform="translate(-33 -33) scale(4.125)" d="'+icons.github+'"/>',
    '</g></g></svg>\n'
  ].join('\n');
}
