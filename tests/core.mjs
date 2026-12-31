import {solve,svg,audit} from "../engine.mjs"
import {cases} from "../cases.mjs"
import {spawnSync} from "node:child_process"
import assert from "node:assert/strict"
import {mkdirSync,writeFileSync} from "node:fs"
const chart=(rows,limit=4,on=[],off=[])=>({rows,limit,on,off})
const checks=cases.map(({en,input})=>{
  const r=solve(input)
  if(!r.plan){
    assert.deepEqual(r.witness,[7,11])
    assert.throws(()=>svg(r),/No feasible/)
    return {en,witness:r.witness}
  }
  for(const p of [r.plan,r.greedy,r.balanced])assert.deepEqual(audit(input,p.catches),p)
  const v=svg(r)
  assert.equal((v.match(/<circle |M0 -7/g)||[]).length,r.plan.catches.length)
  return {en,count:r.plan.catches.length,scores:[r.plan.score,r.greedy.score,r.balanced.score],ties:r.ties}
})
assert.deepEqual(checks[1].scores,[0,66,59])
assert.equal(checks[1].count,82)
assert.equal(checks[2].count,1)
assert.equal(checks[2].ties,"2")
for(const row of cases[2].input.rows)assert.equal(solve(chart([row])).plan.catches.length,0)
const sample=chart(["AAAAAA"])
const bad=[null,{},[],{...sample,extra:false},...["","aBaaBB","AAAAAA\n","ABABB","ABABAZ","A".repeat(201),null].map(a=>chart([a])),
  chart(Array(101).fill("ABABAB")),chart(["ABABAB","AAAAAAA"]),chart([]),chart(new Array(1)),
  ...[1.1,0,13,true,null,Infinity,"4"].map(x=>chart(sample.rows,x)),
  ...[[0],[7],[1,1],[false],null,[NaN],["3"],[1.2]].map(x=>chart(sample.rows,2,x)),chart(sample.rows,3,[1],[1])]
for(const i of bad)assert.throws(()=>solve(i))
for(const ids of [[2,1],[1,1],[7],[],[2.5]])assert.throws(()=>audit(sample,ids))
assert.throws(()=>audit(chart(["AAAAAA"],4,[1]),[3]))
assert.throws(()=>audit(chart(["AAAAAA"],4,[],[3]),[3]))
for(const rows of [["A".repeat(196)],Array(100).fill("AABB".repeat(16)),Array(100).fill("A".repeat(200))]){
  const i=chart(rows,rows.length===1?6:1)
  const r=solve(i)
  assert.equal(r.status,"limited")
  assert.equal(r.ties,null)
  assert.equal(r.plan.catches.length,rows.join("").match(/A+|B+/g).reduce((n,s)=>n+Math.floor(s.length/(i.limit+1)),0))
  assert.deepEqual(r.plan,audit(i,r.plan.catches))
  assert.match(svg(r),/Search limit reached/)
}
const cli=(args,input)=>spawnSync(process.execPath,["cli.mjs",...args],{encoding:"utf8",input,maxBuffer:16*1024**2})
const trial=solve(cases[0].input)
trial.plan.score++
mkdirSync("dist",{recursive:true})
writeFileSync("dist/broken.json",JSON.stringify(trial))
const fail=cli(["--verify","dist/broken.json"])
assert.equal(fail.status,1);assert.match(fail.stderr,/Report differs from replay/)
for(const text of [JSON.stringify(sample).replace('4','4.0000000000000001'),JSON.stringify(sample).replace('4','4,"li\\u006dit":1'),
  "{",Buffer.from([255])," ".repeat(2097153)])assert.equal(cli(["-"],text).status,1)
const whole=chart(Array(100).fill("A".repeat(200)),2,Array.from({length:20000},(_,j)=>j+1))
const biggest=cli(["-"],JSON.stringify(whole))
assert.equal(biggest.status,0)
assert.equal(cli(["--verify"],biggest.stdout).stdout,"Verified\n")
assert.deepEqual(JSON.parse(cli(["--audit"],JSON.stringify({input:sample,catches:[3]})).stdout),audit(sample,[3]))
console.log(JSON.stringify({checks,invalid:bad.length,fullReplayBytes:Buffer.byteLength(biggest.stdout),corruption:fail.stderr.trim()},null,2))
