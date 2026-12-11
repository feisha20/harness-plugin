import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recentOnline,collectGlobal,taskProgress,unclosed,SNAPSHOT_VERSION,sprintActualEnd,sprintCloseDate,closedOverdueDays,filterRecentClosed} from './global.js';
import {bugAgeMs,daysOpen} from './data.js';
test('仅保留未关闭冲刺，包含已关闭项目下的遗留冲刺；跨冲刺缺陷去重',async()=>{
 const calls=[];
 const reader=async(r,scope,id)=>{
  calls.push([r,scope,id]);
  if(r==='projects')return [{id:1,name:'历史项目',status:'closed'},{id:2,name:'当前项目',status:'doing'}];
  if(r==='executions')return id===1?[{id:10,type:'sprint',name:'遗留',status:'doing',end:'2026-11-01'},{id:11,type:'sprint',status:'closed'},{id:12,type:'stage',status:'wait'}]:[{id:20,type:'sprint',name:'未开始',status:'wait',end:'2026-12-01'}];
  if(r==='bugs')return [{id:100,status:'active',onlineIssue:'1',pri:'1',openedDate:'2026-11-01 00:00:00'}];
  return [];
 };
 const d=await collectGlobal(reader,Date.parse('2026-11-09T12:00:00+08:00'));
 assert.deepEqual(d.sprints.map(s=>s.id),[10,20]);assert.equal(d.bugs.length,1);assert.equal(d.summary.onlineOpen,1);assert.equal(d.summary.delayed,1);assert.equal(d.complete,true);
 assert(!calls.some(([r,_,id])=>r==='bugs'&&id===11));
 assert.equal(unclosed({status:'closed'}),false);
});
test('读取失败明确标记部分数据，不把失败当零',async()=>{
 const reader=async(r,scope,id)=>{
  if(r==='projects')return [{id:1,name:'甲'},{id:2,name:'乙'}];
  if(r==='executions'){if(id===2)throw Error();return [{id:10,type:'sprint',status:'doing'}];}
  if(r==='tasks')throw Error();return [];
 };
 const d=await collectGlobal(reader);
 assert.equal(d.complete,false);assert.equal(d.warnings.length,1);assert.equal(d.sprints[0].tasks,null);assert.equal(d.sprints[0].warnings.length,1);
});
test('最近30天线上问题包含关闭记录，准确处理日期边界',()=>{
 const mk=(id,date,onlineIssue='1',status='active')=>({id,openedDate:date,onlineIssue,status});
 const result=recentOnline([mk(1,'2026-10-11 00:00:00'),mk(2,'2026-10-10 23:59:59'),mk(3,'2026-11-09 00:00:00','1','closed'),mk(4,'2026-11-10 00:00:00'),mk(5,'2026-11-01 00:00:00','0'),mk(6,'')],Date.parse('2026-11-08T16:00:00Z'));
 assert.equal(result.from,'2026-10-11');assert.equal(result.to,'2026-11-09');
 assert.deepEqual(result.items.map(b=>b.id),[1,3]);
});
test('任务完成率排除父任务和取消任务',()=>{
 assert.deepEqual(taskProgress([{id:1,isParent:'1',status:'doing'},{id:2,parent:1,status:'done'},{id:3,status:'cancel'},{id:4,status:'doing'}]),{total:2,done:1});
 assert.equal(taskProgress(null),null);
});
test('问题创建人取禅道姓名，与当前指派人无关',async()=>{
 const reader=async r=>{
  if(r==='users')return [{account:'qa',realname:'测试姓名'}];
  if(r==='projects')return [{id:1,name:'项目'}];
  if(r==='executions')return [{id:2,type:'sprint',status:'doing'}];
  if(r==='bugs')return [{id:3,openedBy:'qa',assignedTo:'closed'},{id:4,openedBy:'missing'}];
  return [];
 };
 const d=await collectGlobal(reader);
 assert.equal(d.bugs[0].creatorName,'测试姓名');
 assert.equal(d.bugs[1].creatorName,'姓名未获取');
});
test('忽略仅排除关注冲刺，线上问题仍保留；取消忽略恢复需求任务加载',async()=>{
 const calls=[];
 const reader=async(r,scope,id)=>{
  if(r==='projects')return [{id:1,name:'项目'}];
  if(r==='executions')return [{id:2,type:'sprint',status:'doing'},{id:3,type:'sprint',status:'doing'}];
  if(scope==='execution')calls.push([r,id]);
  if(r==='bugs')return [{id:id*10,status:'active',onlineIssue:'1',openedDate:'2026-11-09 00:00:00'}];
  return [];
 };
 const now=Date.parse('2026-11-09T12:00:00+08:00');
 const d=await collectGlobal(reader,now,[{id:'2',name:'忽略项'}]);
  assert.deepEqual(calls.filter(([,id])=>id===2),[['bugs',2]]);
  assert.deepEqual(d.sprints.map(s=>s.id),[3]);assert.equal(d.summary.openBugs,1);assert.equal(d.recentOnline.items.length,2);
 calls.length=0;
 const restored=await collectGlobal(reader,now,[]);
  assert.equal(calls.filter(([,id])=>id===2).length,3);assert.equal(restored.summary.openBugs,2);
  assert.deepEqual(d.recentOnline.items.map(b=>b.id).sort(),restored.recentOnline.items.map(b=>b.id).sort());
  const allIgnored=await collectGlobal(reader,now,[{id:'2'},{id:'3'}]);
  assert.equal(allIgnored.sprints.length,0);assert.equal(allIgnored.recentOnline.items.length,2);
});
test('问题龄期：已关闭按创建到关闭计算，未关闭按创建至今计算，缺关闭时间返回null',()=>{
 const later=Date.parse('2026-12-01T12:00:00+08:00');
 const closedBug={status:'closed',openedDate:'2026-11-05 10:10:21',closedDate:'2026-11-11 13:50:32',lastEditedDate:'2026-11-28 00:00:00'};
 assert.equal(daysOpen(closedBug,later),6);
 assert.equal(bugAgeMs(closedBug,later),Date.parse('2026-11-11T13:50:32+08:00')-Date.parse('2026-11-05T10:10:21+08:00'));
 const activeBug={status:'active',openedDate:'2026-11-20 12:00:00'};
 assert.equal(daysOpen(activeBug,later),11);
 const resolvedBug={status:'resolved',openedDate:'2026-11-29 06:00:00'};
 assert.equal(daysOpen(resolvedBug,later),2);
 const closedMissing={status:'closed',openedDate:'2026-11-05 10:10:21',lastEditedDate:'2026-11-11 13:50:32'};
 assert.equal(bugAgeMs(closedMissing,later),null);
 assert.equal(daysOpen(closedMissing,later),null);
});
test('collectGlobal 输出 schemaVersion 并保留 severity 与 closedDate',async()=>{
 const reader=async r=>{
  if(r==='projects')return [{id:1,name:'项目'}];
  if(r==='executions')return [{id:2,type:'sprint',status:'doing'}];
  if(r==='bugs')return [{id:10,status:'closed',severity:'2',pri:'1',onlineIssue:'1',openedDate:'2026-11-23 14:38:36',closedDate:'2026-11-24 10:00:00'}];
  return [];
 };
 const d=await collectGlobal(reader,Date.parse('2026-12-01T12:00:00+08:00'));
 assert.equal(d.schemaVersion,SNAPSHOT_VERSION);
 assert.equal(d.bugs[0].severity,'2');
 assert.equal(d.bugs[0].closedDate,'2026-11-24 10:00:00');
 assert.equal(d.recentOnline.items[0].severity,'2');
 assert.equal(d.recentOnline.items[0].closedDate,'2026-11-24 10:00:00');
});
test('最近一个月已关闭冲刺过滤边界与类型排除',()=>{
 const now=Date.parse('2026-12-07T15:00:00+08:00');
 const items=[
  {id:1,type:'sprint',status:'closed',closedDate:'2026-11-08 00:00:00',realEnd:'2026-11-08'},
  {id:2,type:'sprint',status:'closed',closedDate:'2026-11-07 23:59:59',realEnd:'2026-11-07'},
  {id:3,type:'sprint',status:'closed',closedDate:'2026-12-07 12:00:00',realEnd:'2026-12-07'},
  {id:4,type:'sprint',status:'closed',closedDate:'2026-12-08 00:00:00',realEnd:'2026-12-08'},
  {id:5,type:'sprint',status:'closed',closedDate:'',realEnd:'2026-11-20'},
  {id:6,type:'stage',status:'closed',closedDate:'2026-11-20 10:00:00'},
  {id:7,type:'sprint',status:'closed',deleted:'1',closedDate:'2026-11-20 10:00:00'},
  {id:8,type:'sprint',status:'doing',closedDate:'2026-11-20 10:00:00'}
 ];
 const res=filterRecentClosed(items,now);
 assert.equal(res.from,'2026-11-08');
 assert.equal(res.to,'2026-12-07');
 assert.deepEqual(res.items.map(x=>x.id),[1,3,5]);
});
test('已关闭冲刺实际完成时间与逾期天数优先取 realEnd 而非 closedDate',()=>{
 const onTimeLateClose={end:'2026-11-30',realEnd:'2026-11-30',closedDate:'2026-12-03 16:14:23'};
 assert.equal(sprintActualEnd(onTimeLateClose),'2026-11-30');
 assert.equal(sprintCloseDate(onTimeLateClose),'2026-12-03');
 assert.equal(closedOverdueDays(onTimeLateClose),0);

 const overdue={end:'2026-10-31',realEnd:'2026-11-20',closedDate:'2026-11-20 21:39:01'};
 assert.equal(closedOverdueDays(overdue),20);

 const early={end:'2026-11-30',realEnd:'2026-11-25',closedDate:'2026-11-26 19:54:07'};
 assert.equal(closedOverdueDays(early),-5);

 const legacyFallback={end:'2026-11-10',realEnd:'0000-00-00',closedDate:'2026-11-15 10:00:00'};
 assert.equal(sprintActualEnd(legacyFallback),'2026-11-15');
 assert.equal(closedOverdueDays(legacyFallback),5);

 assert.equal(closedOverdueDays({end:'2026-11-30',realEnd:'',closedDate:''}),null);
 assert.equal(closedOverdueDays({end:'0000-00-00',realEnd:'2026-11-30'}),null);
});
test('collectGlobal 独立输出近30天已关闭冲刺且不影响未关闭统计',async()=>{
 const reader=async(r,scope,id)=>{
  if(r==='users')return [{account:'qa',realname:'测试姓名'}];
  if(r==='projects')return [{id:1,name:'历史项目',status:'closed'},{id:2,name:'当前项目',status:'doing'}];
  if(r==='executions'){
   if(id===1)return [{id:11,type:'sprint',name:'旧关闭',status:'closed',end:'2026-10-01',realEnd:'2026-10-02',closedDate:'2026-10-02 12:00:00'}];
   return [
    {id:20,type:'sprint',name:'进行中冲刺',status:'doing',end:'2026-12-15'},
    {id:21,type:'sprint',name:'逾期已关闭',status:'closed',end:'2026-10-31',realEnd:'2026-11-20',closedDate:'2026-11-20 21:00:00'},
    {id:22,type:'sprint',name:'按期已关闭',status:'closed',end:'2026-11-30',realEnd:'2026-11-30',closedDate:'2026-12-03 16:00:00'}
   ];
  }
  if(r==='stories')return [{id:1,status:'closed'}];
  if(r==='tasks')return [{id:2,status:'done'}];
  if(r==='bugs'){
   if(id===21)return [{id:210,status:'active',openedBy:'qa',openedDate:'2026-11-15 10:00:00',onlineIssue:'1'}];
   if(id===22)return [{id:220,status:'closed',openedBy:'qa',openedDate:'2026-11-28 10:00:00',closedDate:'2026-11-29 10:00:00'}];
   return [{id:200,status:'active',openedBy:'qa',openedDate:'2026-12-01 10:00:00',onlineIssue:'0'}];
  }
  return [];
 };
 const now=Date.parse('2026-12-07T15:00:00+08:00');
 // 即使冲刺22曾在忽略清单中，近30天已关闭仍应完整展示
 const d=await collectGlobal(reader,now,[{id:'22',name:'按期已关闭'}]);
 assert.deepEqual(d.sprints.map(s=>s.id),[20]);
 assert.equal(d.summary.sprints,1);
 assert.equal(d.summary.openBugs,1);
 assert.equal(d.recentOnline.items.length,0);
 assert.equal(d.recentClosed.from,'2026-11-08');
 assert.equal(d.recentClosed.to,'2026-12-07');
 assert.deepEqual(d.recentClosed.items.map(s=>s.id),[22,21]);
 assert.equal(d.recentClosed.items[0].realEnd,'2026-11-30');
 assert.equal(d.recentClosed.items[1].bugs[0].creatorName,'测试姓名');
 assert.equal(d.complete,true);
});
test('已关闭冲刺子资源读取失败时标记 complete 为 false',async()=>{
 const reader=async(r,scope,id)=>{
  if(r==='projects')return [{id:1,name:'项目'}];
  if(r==='executions')return [{id:30,type:'sprint',name:'已关闭',status:'closed',end:'2026-12-01',realEnd:'2026-12-01',closedDate:'2026-12-01 18:00:00'}];
  if(r==='stories')throw Error('boom');
  return [];
 };
 const d=await collectGlobal(reader,Date.parse('2026-12-07T15:00:00+08:00'));
 assert.equal(d.complete,false);
 assert.equal(d.recentClosed.items[0].stories,null);
 assert.equal(d.recentClosed.items[0].warnings.length,1);
});
