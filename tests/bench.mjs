import assert from "node:assert/strict"
import {cpus} from "node:os"
import {solve,audit} from "../engine.mjs"
import {cases} from "../cases.mjs"

const seed=74183
let state=seed
function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32}
function chart(i){
  const rows=[],on=[],off=[],width=[24,36,48,72][i%4],height=8+Math.floor(random()*9)
  const limit=3+Math.floor(random()*4)
  const flip=[.15,.3,.5,.7][(i>>2)%4]
  let yarn="A"
  for(let r=0;r<height;r++){
    let row=""
    for(let c=0;c<width;c++){
      if(random()<flip)yarn=yarn==="A"?"B":"A"
      row+=yarn
      const roll=random(),p=r*width+c+1
      if(roll<.01)on.push(p)
      else if(roll>.96)off.push(p)
    }
    rows.push(row)
  }
  return {rows,on,off,limit}
}
function describe(input){
  const {status,plan,greedy,balanced}=solve(input)
  if(!plan)return {status}
  for(const p of [plan,greedy,balanced]){
    assert.equal(p.catches.length,plan.catches.length)
    assert.deepEqual(audit(input,p.catches),p)
    assert(p.score>=plan.score)
  }
  return {status,count:plan.catches.length,score:plan.score,greedy:greedy.score,balanced:balanced.score}
}
// 20 independent columns of 6-stitch runs. Each catch must lie
// between stitches 2 and 5. Count zero-cost walks in those four states.
let ways=[1n,1n,1n,1n]
for(let k=1;k<48;k++)ways=ways.map((_,j)=>ways.reduce((a,x,i)=>a+(Math.abs(i-j)>=2?x:0n),0n))
const expected=String(ways.reduce((a,b)=>a+b)**20n)
const stripe={rows:Array(48).fill("AAAAAABBBBBB".repeat(10)),limit:4,on:[],off:[]}
function timed(input){
  const samples=[]
  for(let trial=0;trial<13;trial++){
    const t=performance.now(),r=solve(input),ms=performance.now()-t
    assert.equal(r.status,"exact")
    if(input===stripe){
      assert.equal(r.plan.score,0);assert.equal(r.plan.catches.length,960)
      assert.equal(r.ties,expected)
    }
    if(trial)samples.push(+ms.toFixed(3))
  }
  const sorted=samples.slice().sort((a,b)=>a-b)
  return {...describe(input),samples,p95ms:sorted[Math.ceil(.95*sorted.length)-1]}
}
const cuff=timed(cases[1].input),stress=timed(stripe)
const peakMiB=process.resourceUsage().maxRSS/1024
const panel=Array.from({length:160},(_,i)=>describe(chart(i)))
const summary={}
for(const status of ["exact","limited","impossible"]){
  const a=panel.filter(r=>r.status===status)
  const wins=k=>a.filter(r=>r.score<r[k]).length
  summary[status]={n:a.length,beatGreedy:wins("greedy"),beatBalanced:wins("balanced"),
    beatBoth:a.filter(r=>r.score<Math.min(r.greedy,r.balanced)).length}
}
console.log(JSON.stringify({cpu:cpus()[0].model,node:process.version,platform:process.platform,
  peakMiB,cuff,stress,expected,seed,summary,panel},null,2))
assert(cuff.p95ms<1500&&stress.p95ms<1500&&peakMiB<350)
