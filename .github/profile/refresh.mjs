import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import * as http from 'node:http';
import { publicData } from './public-data.mjs';
import { renderActivity } from './cards.mjs';
import { projectStars, publicCounters, readCounters, statsPanel } from './stats.mjs';

http.setGlobalProxyFromEnv?.();
const run = promisify(execFile);
const root = new URL('../../', import.meta.url);
const readme = new URL('README.md',root);
const previous = await readFile(readme, 'utf8');
const start = '<!-- activity:start -->';
const end = '<!-- activity:end -->';
const first = previous.indexOf(start);
const last = previous.indexOf(end);
if (first < 0 || last <= first || first !== previous.lastIndexOf(start) || last !== previous.lastIndexOf(end))
  throw new Error('Expected a single activity section in README.md');

// Only use the public endpoints and the fixed queries in public-data.mjs.
async function get(path) {
  const {stdout} = await run('gh', ['api','--hostname','github.com','--method','GET',path],
    {windowsHide:true,timeout:30000,maxBuffer:12 * 1024 * 1024});
  return JSON.parse(stdout);
}
const data = await publicData(get);
const [stars,counters] = await Promise.all([
  projectStars(data,get),
  publicCounters('https://github-readme-stats-fast.vercel.app/api?username=hwl668&show_icons=true&rank_icon=github&cache_seconds=43200&disable_animations=true')
    .catch(async () => {
      console.warn('Stats service unavailable, retaining previous non-star counters.');
      return readCounters(await readFile(new URL('assets/stats.svg',root),'utf8'));
    })
]);
const {html,assets} = renderActivity(data);
assets['assets/stats.svg'] = statsPanel({...counters,stars});
assets['assets/stats-dark.svg'] = statsPanel({...counters,stars},true);
const next = previous.slice(0,first + start.length) + '\n\n' + html + '\n\n' + previous.slice(last);
for (const [name, content] of Object.entries(assets)) {
  if (!/^assets\/[\w-]+\.svg$/.test(name)) throw new Error('Invalid asset path');
  await writeFile(new URL(name,root),content);
}
if (next !== previous) await writeFile(readme,next);
console.log('Merged:',data.merged.length,'Integrated:',data.integrated.length,'Open:',data.open.length,'Projects:',data.repos.length,'Stars:',stars);
