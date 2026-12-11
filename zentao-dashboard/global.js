import { read, pick, fields, isOnline, daysOpen, CACHE_TTL_MS } from './data.js';
import { preferences } from './preferences.js';
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SNAPSHOT_FILE = fileURLToPath(new URL('./.local/snapshot.json', import.meta.url));
export const SNAPSHOT_VERSION = 3;

function loadPersistentSnapshot() {
  try {
    const raw = readFileSync(SNAPSHOT_FILE, 'utf8');
    const data = JSON.parse(raw);
    if (data && typeof data === 'object' && data.value && data.key && data.value.schemaVersion === SNAPSHOT_VERSION) return data;
  } catch (e) {
    if (e.code !== 'ENOENT') console.warn('持久化快照读取失败:', e.message);
  }
  return null;
}

function savePersistentSnapshot(snapshotObj) {
  try {
    mkdirSync(dirname(SNAPSHOT_FILE), { recursive: true });
    const temp = SNAPSHOT_FILE + '.tmp';
    writeFileSync(temp, JSON.stringify(snapshotObj), { mode: 0o600 });
    renameSync(temp, SNAPSHOT_FILE);
  } catch (e) {
    console.warn('持久化快照保存失败:', e.message);
  }
}

// 限制并发，避免全局汇总同时压满禅道接口。
async function pool(items, fn, limit = 4) {
  const result = new Array(items.length);
  let cursor = 0;
  await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{
    while(cursor<items.length){const i=cursor++;result[i]=await fn(items[i]);}
  }));
  return result;
}
export const unclosed = x => x.status !== 'closed' && !['1','true'].includes(String(x.deleted));
export function taskProgress(tasks) {
  if (!tasks) return null;
  const parents = new Set(tasks.filter(x=>Number(x.parent)>0).map(x=>String(x.parent)));
  const leaves = tasks.filter(x=>x.status!=='cancel'&&!['1','true'].includes(String(x.isParent))&&!parents.has(String(x.id)));
  return {total:leaves.length,done:leaves.filter(x=>['done','closed'].includes(x.status)).length};
}
// 上海日期的最近30个自然日，含今天，保留各处理状态。
export function recentClosedRange(now = Date.now()) {
  const to = new Date(now).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const from = new Date(Date.parse(to + 'T00:00:00+08:00') - 29 * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  return { from, to };
}
export function normalizeZentaoDate(value) {
  const d = String(value || '').trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && d !== '0000-00-00' ? d : '';
}
export function sprintActualEnd(sprint) {
  return normalizeZentaoDate(sprint?.realEnd) || normalizeZentaoDate(sprint?.closedDate);
}
export function sprintCloseDate(sprint) {
  return normalizeZentaoDate(sprint?.closedDate) || normalizeZentaoDate(sprint?.realEnd);
}
export function closedOverdueDays(sprint) {
  const actualEnd = sprintActualEnd(sprint);
  const planEnd = normalizeZentaoDate(sprint?.end);
  if (!actualEnd || !planEnd) return null;
  return Math.round((Date.parse(actualEnd + 'T00:00:00+08:00') - Date.parse(planEnd + 'T00:00:00+08:00')) / 86400000);
}
export function filterRecentClosed(executions, now = Date.now()) {
  const { from, to } = recentClosedRange(now);
  const items = executions.filter(x => {
    if (x.status !== 'closed' || ['1', 'true'].includes(String(x.deleted)) || (x.type && x.type !== 'sprint')) return false;
    const d = sprintCloseDate(x);
    return Boolean(d) && d >= from && d <= to;
  });
  return { from, to, items };
}
export function recentOnline(bugs, now = Date.now()) {
  const { from, to } = recentClosedRange(now);
  const items = bugs.filter(b=>{
    const date = String(b.openedDate || '').slice(0,10);
    return isOnline(b) && /^\d{4}-\d{2}-\d{2}$/.test(date) && date>=from && date<=to;
  });
  return {from,to,items};
}
export async function collectGlobal(reader = read, now = Date.now(), ignoredSprints = []) {
  const warnings=[];
  let users=[];
  try { users=await reader('users'); }
  catch { warnings.push('禅道用户姓名读取失败，创建人姓名未评估'); }
  const names=new Map(users.map(u=>[String(u.account),u.realname]));
  // 必须遍历全部可见项目，关闭项目下也可能遗留未关闭冲刺或近30天关闭记录。
  const projects=await reader('projects');
  const groups=await pool(projects,async p=>{
    try {
      return (await reader('executions','project',p.id))
        .filter(x=>!['1','true'].includes(String(x.deleted))&&(!x.type||x.type==='sprint'))
        .map(x=>({...x,projectName:p.name,projectId:p.id}));
    } catch { warnings.push('项目「'+p.name+'」冲刺清单读取失败');return []; }
  });
  const allSprints = [...new Map(groups.flat().map(x=>[String(x.id),x])).values()];
  const unique = allSprints.filter(unclosed);
  const ignoredIds=new Set(ignoredSprints.map(s=>String(s.id)));
  const sprints=await pool(unique.filter(ex=>!ignoredIds.has(String(ex.id))),async ex=>{
    const data={...pick([ex],fields.executions)[0],projectName:ex.projectName,projectId:ex.projectId,warnings:[]};
    // 每个工作者逐项查询，全局最多4个在途请求。
    for(const name of ['stories','tasks','bugs']) {
      try { data[name]=pick(await reader(name,'execution',ex.id),fields[name]); }
      catch {data[name]=null;data.warnings.push(({stories:'需求',tasks:'任务',bugs:'缺陷'})[name]+'读取失败');}
    }
    return data;
  });
  const { from: closedFrom, to: closedTo, items: recentClosedRaw } = filterRecentClosed(allSprints, now);
  const closedSprints=await pool(recentClosedRaw,async ex=>{
    const data={...pick([ex],fields.executions)[0],projectName:ex.projectName,projectId:ex.projectId,warnings:[]};
    for(const name of ['stories','tasks','bugs']) {
      try { data[name]=pick(await reader(name,'execution',ex.id),fields[name]); }
      catch {data[name]=null;data.warnings.push(({stories:'需求',tasks:'任务',bugs:'缺陷'})[name]+'读取失败');}
    }
    if (data.bugs) {
      for (const b of data.bugs) {
        const creator=b.openedBy;
        const account=typeof creator==='object'&&creator?creator.account:creator;
        b.creatorName=names.get(String(account)) || (typeof creator==='object'&&creator?creator.realname:'') || '姓名未获取';
      }
    }
    return data;
  });
  closedSprints.sort((a,b)=>
    sprintActualEnd(b).localeCompare(sprintActualEnd(a)) ||
    String(b.closedDate||'').localeCompare(String(a.closedDate||''))
  );
  const today=new Date(now).toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
  const bugs=[...new Map(sprints.flatMap(s=>(s.bugs||[]).map(b=>({...b,sprintName:s.name,projectName:s.projectName}))).map(b=>[String(b.id),b])).values()];
  // 线上问题独立于关注清单；忽略项只补查缺陷，不加载需求和任务。
  const ignoredBugs=await pool(unique.filter(ex=>ignoredIds.has(String(ex.id))),async ex=>{
    try { return pick(await reader('bugs','execution',ex.id),fields.bugs).map(b=>({...b,sprintName:ex.name,projectName:ex.projectName})); }
    catch {warnings.push('冲刺「'+ex.name+'」线上问题读取失败');return [];}
  });
  const onlineSource=[...new Map([...bugs,...ignoredBugs.flat()].map(b=>[String(b.id),b])).values()];
  for (const b of onlineSource) {
    const creator=b.openedBy;
    const account=typeof creator==='object'&&creator?creator.account:creator;
    b.creatorName=names.get(String(account)) || (typeof creator==='object'&&creator?creator.realname:'') || '姓名未获取';
  }
  const open=bugs.filter(b=>b.status!=='closed');
  const delayed=s=>/^\d{4}-\d{2}-\d{2}$/.test(s.end)&&s.end!=='0000-00-00'&&s.end<today;
  sprints.sort((a,b)=>Number(delayed(b))-Number(delayed(a))||String(a.end).localeCompare(String(b.end)));
  return {schemaVersion:SNAPSHOT_VERSION,sprints,bugs,ignoredSprints,recentOnline:recentOnline(onlineSource,now),recentClosed:{from:closedFrom,to:closedTo,items:closedSprints},warnings,complete:warnings.length===0&&sprints.every(s=>!s.warnings.length)&&closedSprints.every(s=>!s.warnings.length),summary:{
    sprints:sprints.length,delayed:sprints.filter(delayed).length,openBugs:open.length,
    onlineOpen:open.filter(isOnline).length,pendingVerification:open.filter(b=>b.status==='resolved').length,
    highPriority:open.filter(b=>Number(b.pri)>0&&Number(b.pri)<=2).length,
    aging:open.filter(b=>b.status==='active'&&daysOpen(b,now)>7).length
  },scope:'上方统计为未忽略的关注冲刺；已关闭页签覆盖近30天关闭的冲刺；下方最近30天线上问题覆盖全部未关闭冲刺，含已忽略项。',readAt:new Date(now).toISOString()};
}
let snapshot = loadPersistentSnapshot(), running, generation = 0;
export function invalidateGlobal() { generation++; snapshot = undefined; running = undefined; }
export function getCachedSnapshot() {
  const ignored = preferences.list(), key = JSON.stringify(ignored);
  if (snapshot && snapshot.key === key) return snapshot.value;
  return null;
}
export function globalSnapshot(fresh = false) {
  const ignored = preferences.list(), key = JSON.stringify(ignored), revision = generation;
  // 如果不是强制拉取最新，且内存或持久化中有快照且仍在10分钟有效期内，直接返回
  if (!fresh && snapshot && snapshot.key === key && Date.now() - snapshot.at < CACHE_TTL_MS) {
    return Promise.resolve(snapshot.value);
  }
  // 如果当前已有同条件的采集任务在执行，复用该任务
  if (!running || running.key !== key) {
    const fallbackValue = snapshot && snapshot.key === key ? snapshot.value : null;
    const job = collectGlobal(read, Date.now(), ignored)
      .then(value => {
        if (revision === generation) {
          snapshot = { key, at: Date.now(), value };
          savePersistentSnapshot(snapshot);
        }
        return value;
      })
      .catch(err => {
        // 如果本次刷新未获取到新数据（网络故障、接口报错或超时），但存在上一次采集的信息，则继续使用上次信息兜底
        if (fallbackValue) {
          console.warn('获取新数据失败，回退复用持久化的上一次看板数据:', err.message);
          return fallbackValue;
        }
        throw err;
      })
      .finally(() => {
        if (running === job) running = null;
      });
    job.key = key;
    running = job;
  }
  return running;
}
