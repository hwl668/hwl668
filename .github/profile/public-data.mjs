// Public data only. These queries never request the viewer's private activity.
export const login = 'hwl668';
export const gh = 'https://github.com';
export const prQuery = state => 'author:' + login + ' is:pr is:public -user:' + login +
  (state==='all'?'':state==='unmerged'?' is:closed is:unmerged':' is:' + state);
export const searchLink = state => gh + '/search?' + new URLSearchParams({ q: prQuery(state), type: 'pullrequests' });
export const repoLink = gh + '/' + login + '?tab=repositories&type=source';
export const prLink = (repo, number) => gh + '/' + repo + '/pull/' + number;
export const prList = repo => gh+'/'+repo+'/pulls?'+new URLSearchParams({q:'is:pr author:'+login+' is:merged'});
// Keep this list editorial. A closed PR alone is never evidence of adoption.
const verified = [
  { repo: 'NousResearch/hermes-agent', number: 176881, via: 177024,
    commit: 'dbc0593d47eeafa54466c302f1d732396ace0698', note: '8125498810' },
  { repo: 'saadkamal/opensky', number: 586, via: 613,
    commit: '3053bb7015fcd701f3450baaf7e971e72f7e8b2b', note: '7934832411' }
];

function fail(message) { throw new Error(message); }
function validRepo(name) { return /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(name); }
const byTime = (a, b) => b.at.localeCompare(a.at) || b.number - a.number;
const keyOf = p => p.repo.toLowerCase() + '#' + p.number;

export async function publicData(get) {
  async function getPRs(state) {
    let rows = [], total;
    for (let page = 1; page <= 10; page++) {
      const query = new URLSearchParams({ q: prQuery(state), per_page: 100, page });
      const result = await get('search/issues?' + query);
      if (result.incomplete_results || !Array.isArray(result.items) ||
          !Number.isInteger(result.total_count) || result.total_count > 1000)
        fail('GitHub 返回的 PR 列表不完整，请稍后重试或按日期拆分查询。');
      total = result.total_count;
      for (const p of result.items) {
        const repo = p.html_url?.match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/pull\/[0-9]+$/)?.[1];
        const at = state === 'merged' ? p.pull_request?.merged_at : state==='unmerged' ? p.closed_at : p.created_at;
        if (!repo || !validRepo(repo) || repo.split('/')[0].toLowerCase() === login ||
            p.user?.login?.toLowerCase() !== login || !Number.isInteger(p.number) ||
            !p.pull_request || !at || (state === 'open' && p.state !== 'open') ||
            (state==='unmerged' && (p.state!=='closed' || p.pull_request.merged_at)))
          fail('有一项 PR 的归属或合并状态无法确认，本次未替换数据。');
        rows.push({ repo, number: p.number, at, title: p.title });
      }
      if (rows.length >= total || !result.items.length) break;
    }
    if (new Set(rows.map(keyOf)).size !== total || rows.length !== total)
      fail('GitHub 搜索结果在翻页时发生了变化，请重试。');
    return rows.sort(byTime);
  }
  async function getRepos() {
    const repos = [];
    for (let page = 1; ; page++) {
      const list = await get('users/' + login + '/repos?type=owner&sort=pushed&per_page=100&page=' + page);
      if (!Array.isArray(list)) fail('未取得公开仓库列表。');
      for (const r of list) {
        if (r.fork || r.private !== false || r.visibility === 'private' ||
            r.owner?.login?.toLowerCase() !== login || r.name.toLowerCase() === login) continue;
        if (!validRepo(r.full_name) || !Number.isInteger(r.stargazers_count)) fail('仓库信息不完整。');
        repos.push({ name: r.name, stars: r.stargazers_count, pushed: r.pushed_at || r.created_at });
      }
      if (list.length < 100) break;
    }
    if (new Set(repos.map(r => r.name)).size !== repos.length) fail('仓库列表有重复，请重试。');
    return repos.sort((a, b) => b.pushed.localeCompare(a.pushed));
  }
  const [merged, open, unmerged, repos] = await Promise.all([
    getPRs('merged'), getPRs('open'), getPRs('unmerged'), getRepos()
  ]);
  const all=[...merged,...open,...unmerged];
  if (new Set(all.map(keyOf)).size !== all.length) fail('GitHub 正在更新 PR 状态，请稍后重试。');
  const integrated = verified.filter(v=>unmerged.some(p=>keyOf(p)===keyOf(v)));
  const closed = unmerged.filter(p=>!integrated.some(v=>keyOf(p)===keyOf(v)));
  return { asOf: new Date().toISOString(), merged, open, integrated, closed, repos };
}
