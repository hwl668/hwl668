import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectStars, readCounters, statsPanel } from './stats.mjs';

const activity = {
  repos: [{name:'personal',stars:11}],
  merged: [{repo:'team/one'}, {repo:'TEAM/ONE'}],
  integrated: [{repo:'team/two'}],
  open: [{repo:'team/one'}, {repo:'team/three'}],
  closed: [{repo:'old/renamed'}, {repo:'team/four'}]
};
test('count distinct canonical projects across PR states and personal projects',async()=>{
  const requests=[];
  const total=await projectStars(activity, async path=>{
    requests.push(path);
    const name=path==='repos/old/renamed'?'team/two':path.slice(6);
    return {private:false,full_name:name,stargazers_count:10};
  });
  assert.equal(total,51);
  assert.equal(requests.filter(p=>p==='repos/team/one').length,1);
});
test('an incomplete lookup cannot publish a partial total',async()=>{
  for (const result of [{private:true,full_name:'team/one',stargazers_count:100},
    {private:false,full_name:'team/one'}, {private:false,full_name:'team/one',stargazers_count:-1}]) {
    await assert.rejects(projectStars(activity,async()=>result));
  }
});
test('both themes display the same total and retain the four non-star statistics',()=>{
  const input='<title>HWL668</title><desc>Total Stars Earned: 2, Total Commits (1y): 46, Total PRs: 32, Total Issues: 8, Contributed to (last year): 13</desc><style>to {stroke-dashoffset: 180.77;}</style>';
  const counters=readCounters(input);
  assert.deepEqual(counters,{commits:46,prs:32,issues:8,contributedTo:13,offset:180.77});
  for (const dark of [false,true]) {
    const svg=statsPanel({...counters,stars:1234567},dark);
    assert.match(svg,/>Total stars earned:<\/text><text [^>]*>1,234,567<\/text>/);
    assert.doesNotMatch(svg,/Total Stars Earned|<script|<style/);
    assert.deepEqual(readCounters(svg),counters);
  }
  assert.throws(()=>readCounters('<svg><title>error</title></svg>'));
});
