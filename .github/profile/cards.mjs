import { gh, login, prLink, prList, repoLink, searchLink } from './public-data.mjs';
import { encode, marker, tile } from './art.mjs';

const owned = [
  ['Scientific-learning-skills-', 'Scientific Learning Skills',
    'Turns source code into short exercises and shows where answers fail.', '把源码变成小练习，写错时给出第一个反例。'],
  ['Agentcheckpoint', 'AgentCheckpoint',
    'Verifies Git state and test results when another agent takes over.', '交接任务时，让下一个 Agent 核对 Git 状态和测试结果。'],
  ['Set2Proto-Diffusion', 'Set2Proto-Diffusion',
    'Tests how discrete diffusion builds prototypes from sets of face features.', '用离散扩散模型研究如何从一组人脸特征生成原型。'],
  ['cityglow-skill', 'CityGlow', 'Draw city night maps from roads and buildings.', '根据路网和建筑轮廓生成城市夜景图。'],
  ['rm-mvp', 'rm-mvp', 'A guided OpenCV pipeline for RoboMaster.', '用 OpenCV 练习 RoboMaster 装甲板识别。'],
  ['TJURM-2024', 'TJURM-2024', 'A RoboMaster auto-aim framework.', 'RoboMaster 自瞄框架。']
];
const projects = new Map(owned.map(r => [r[0],r]));
const names = {
  'vipshop/cache-dit':'Cache-DiT', 'farion1231/cc-switch':'CC Switch',
  'NousResearch/hermes-agent':'Hermes Agent', 'saadkamal/opensky':'OpenSky',
  'flashinfer-ai/flashinfer':'FlashInfer', 'sgl-project/sglang':'SGLang',
  'vllm-project/vllm':'vLLM', 'Thysrael/Horizon':'Horizon', '0x0funky/agent-sprite-forge':'Agent Sprite Forge',
  'agentscope-ai/agentscope':'AgentScope', 'bytedance/deer-flow':'DeerFlow'
};
const display = repo => names[repo] || repo.split('/')[1];
// Stable order for the familiar projects. Future merged repositories join the grid automatically.
const featured = new Map([
  ['vipshop/cache-dit',['cache','Sped up the first DMD forecast.','降低 DMD 首次预测耗时和显存峰值。',1588]],
  ['Thysrael/Horizon',['horizon','Fixed email cleanup and digest dates.','避免误删邮件，修正跨日摘要日期。',521]],
  ['farion1231/cc-switch',['switch','Avoided duplicate balance requests.','从用量页返回时不再重复查询余额。',11142]],
  ['0x0funky/agent-sprite-forge',['forge','Fixed sprite timing and tile offsets.','修正精灵动画时序和地图定位。',56]],
  ['NousResearch/hermes-agent',['hermes','Skipped archived text during /undo.','执行 /undo 时跳过已归档消息的正文。',176881]],
  ['saadkamal/opensky',['sky','Reduced stale frames after scrolling.','减少滚动后仍截到旧画面的情况。',586]]
]);
const chosen = [
  ['flashinfer-ai/flashinfer',11363],
  ['sgl-project/sglang',61920],
  ['vllm-project/vllm',78182],
  ['flashinfer-ai/flashinfer',11386],
];
const byKey = (p,repo,num) => p.repo === repo && p.number === num;
const group = list => {
  const map = new Map();
  for (const p of list) {
    if (!map.has(p.repo)) map.set(p.repo,[]);
    map.get(p.repo).push(p);
  }
  return [...map.entries()];
};

export function renderActivity(data, lang='en') {
  const zh = lang === 'zh', t = (en,cn) => zh ? cn : en;
  const files = {}, blocks = [];
  const add = s => {if(s) blocks.push(s);};
  const link = (href,text,title='') => '<a href="' + encode(href) + '"' +
    (title ? ' title="' + encode(title) + '"' : '') + '>' + encode(text) + '</a>';
  const bold = s => '<strong>' + s + '</strong>';
  const spaced = arr => arr.filter(Boolean).join('&nbsp; · &nbsp;');
  const p = (s,align='') => s ? '<p' + (align?' align="'+align+'"':'') + '>' + s + '</p>' : '';
  const list = arr => arr.length ? '<ul>\n' + arr.map(s=>'  <li>'+s+'</li>').join('\n') + '\n</ul>' : '';
  const repo = r => link(gh + '/' + login + '/' + r.name,projects.get(r.name)?.[1] || r.name);
  const ref = (r,num) => link(prLink(r,num), display(r) + ' #' + num);
  const numbers = prs => prs.map(v=>link(prLink(v.repo,v.number),'#'+v.number,v.title)).join(' ');
  const options = chosen.filter(([r,n]) => data.open.some(x=>byKey(x,r,n)));
  const focus = options.filter((v,i,all)=>all.findIndex(x=>x[0]===v[0])===i).slice(0,3);
  const selected = owned.slice(0,3).map(v=>data.repos.find(r=>r.name===v[0])).filter(Boolean);
  const openCount = t(data.open.length+' open',data.open.length+' 个开放 PR');
  const mergedCount = t(data.merged.length+' merged',data.merged.length+' 个 PR 已合并');
  const viaCount = t(data.integrated.length+' integrated by maintainers',data.integrated.length+' 项由维护者整合');
  const via = data.integrated.map(v=>ref(v.repo,v.number)+' → '+
    link(prLink(v.repo,v.via),'#'+v.via)+' ('+
    link(gh+'/'+v.repo+'/commit/'+v.commit,t('commit','提交'))+' · '+
    link(prLink(v.repo,v.number)+'#issuecomment-'+v.note,t('confirmation','维护者确认'))+')');

  function asset(id, alt, draw, kind='card') {
    const path = './assets/' + id;
    const small = ['(max-width: 403px)', '(min-width: 733px) and (max-width: 832px)'];
    const sources=[];
    for (const compact of (kind==='card'?[true,false]:[false])) for (const dark of [true,false]) {
      const filename=path + (compact ? '-compact':'') + (dark ? '-dark.svg' : '.svg');
      files[filename.slice(2)]=draw(dark,compact);
      if (!compact && !dark) continue;
      const media = (compact ? small : ['']).map(size=>
        [size,dark ? '(prefers-color-scheme: dark)':''].filter(Boolean).join(' and ')).join(', ');
      sources.push('<source media="'+media+'" srcset="'+filename+'">');
    }
    const size = kind==='icon' ? ' width="25" height="25" align="absmiddle"' : '';
    return '<picture>'+sources.join('')+'<img'+size+' src="'+path+'.svg" alt="'+encode(alt)+'"></picture>';
  }

  function section(icon,name) {
    const image=asset('icon-'+icon,'',dark=>marker(icon,dark),'icon');
    return '<h3>'+image+' '+encode(name)+'</h3>';
  }

  function makeCards() {
    const mergedByRepo=new Map(group(data.merged));
    const viaByRepo=new Map(group(data.integrated));
    const known=[...featured.keys()].filter(r=>mergedByRepo.has(r) || viaByRepo.has(r));
    const repos=[...new Set([...known,...mergedByRepo.keys(),...viaByRepo.keys()])];
    const cards=repos.map((r,index)=>{
      const direct=mergedByRepo.get(r)||[], adopted=viaByRepo.get(r)||[];
      const records=[...direct,...adopted];
      const knownInfo=featured.get(r);
      const adoptedStatus=adopted.length===1?t('Via #','整合至 #')+adopted[0].via:
        t(adopted.length+' integrated',adopted.length+' 项已整合');
      const status=direct.length && adopted.length ?
        t(direct.length+' merged · '+adopted.length+' integrated',direct.length+' 合并 · '+adopted.length+' 整合') :
        direct.length===1 ? t('Merged #','已合并 #')+direct[0].number :
        direct.length?t(direct.length+' merged',direct.length+' 个 PR 已合并'):adoptedStatus;
      const target=direct.length>1?prList(r):direct.length===1?prLink(r,direct[0].number):prLink(r,adopted[0].via);
      const description=knownInfo && records.some(pr=>pr.number===knownInfo[3])?
        knownInfo[zh?2:1] : direct[0]?.title || t('Integrated by the maintainers.','由上游维护者整合。');
      const item={name:display(r),status,description};
      const id=knownInfo?.[0] || 'contribution-'+index;
      const alt=item.name+' · '+status+' — '+description;
      const tooltip=records.map(pr=>'#'+pr.number).join(', ');
      return '<a href="'+encode(target)+'" title="'+encode(item.name+' · '+tooltip)+'">'+
        asset(id,alt,(dark,compact)=>tile(item,dark,compact))+'</a>';
    });
    const rows=[];
    for(let i=0;i<cards.length;i+=2) rows.push(cards.slice(i,i+2).join(' '));
    if(rows.length) add(p(rows.join('<br>\n'),'center'));
  }

  function contributionDetails() {
    const closed = data.closed || [];
    const total=data.merged.length+data.open.length+data.integrated.length+closed.length;
    const repoTotal=new Set([...data.merged,...data.integrated,...data.open,...closed].map(p=>p.repo)).size;
    const rows=['<details>', '<summary>'+encode(t('All '+total+' external PRs · '+repoTotal+' repositories',
      '全部 '+total+' 条外部 PR · 涉及 '+repoTotal+' 个仓库'))+'</summary>', ''];
    const addGroup=(arr,heading,url)=>{
      if(!arr.length)return;
      rows.push(p(bold(url?link(url,heading):encode(heading))),
        list(group(arr).map(([r,prs])=>encode(display(r))+' &nbsp; '+numbers(prs))));
    };
    addGroup(data.merged,mergedCount,searchLink('merged'));
    if(via.length) rows.push(p(bold(viaCount)),list(via));
    addGroup(data.open,openCount,searchLink('open'));
    addGroup(closed,t(closed.length+' closed without adoption',closed.length+' 条已关闭，未采纳'));
    rows.push(p('<sub>'+t('External PRs only','仅统计外部 PR')+'</sub>'),'</details>');
    add(rows.join('\n'));
  }

  function projectDetails() {
    if(!data.repos.length) return;
    add(['<details>','<summary>'+encode(t('All '+data.repos.length+' projects','全部 '+data.repos.length+' 个个人项目'))+'</summary>','',
      list(data.repos.map(r=>repo(r)+' &nbsp; ☆ '+r.stars+' · '+r.pushed.slice(0,10))),
      p(link(repoLink,t('Browse on GitHub','在 GitHub 浏览仓库'))),'</details>'].join('\n'));
  }

  add(section('contributions',t('Open source','开源贡献')));
  makeCards();
  if(data.open.length) {
    const recent=focus.length?focus:data.open.slice(0,3).map(pr=>[pr.repo,pr.number]);
    const links=recent.map(([r,n])=>link(prLink(r,n),display(r)+'\u00a0#'+n));
    if(data.open.length>recent.length) links.push(link(searchLink('open'),t('All '+data.open.length,'全部 '+data.open.length+' 条')));
    add(p(bold(t('Open PRs','开放 PR'))+' &nbsp; '+spaced(links)));
  }
  contributionDetails();
  if(data.repos.length) {
    add(section('projects',t('My projects','个人项目')));
    const copy=[
      t('Turns source code into exercises with counterexamples.','从源码生成练习，答错时给出反例。'),
      t('Checks Git state and test results before an agent takes over.','交接任务前核对 Git 状态和测试结果。'),
      t('Experiments with discrete diffusion for face prototypes.','研究如何用离散扩散从人脸特征集合生成原型。')
    ];
    add(list(selected.map(r=>bold(repo(r))+' — '+copy[owned.findIndex(x=>x[0]===r.name)])));
    projectDetails();
  }
  return {assets:files,html:blocks.join('\n\n')};
}
