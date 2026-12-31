import {printChart} from "./print.mjs"
export function svg(result){return printChart(solve(result.input))}
const check=(ok,message)=>{if(!ok)throw Error(message)}
const integer=(x,l,h)=>Number.isInteger(x)&&x>=l&&x<=h
function validate(i){
  check(i&&typeof i==="object"&&!Array.isArray(i)&&Object.keys(i).sort().join()==="limit,off,on,rows","Use rows, limit, on, off")
  const {rows,limit,on,off}=i
  check(Array.isArray(rows)&&integer(rows.length,1,100)&&Array.from(rows).every(s=>
    typeof s==="string"&&integer(s.length,6,200)&&s.length===rows[0].length&&!/[^AB]/.test(s)),"Use 1–100 equal rows of 6–200 A/B stitches")
  check(integer(limit,1,12),"Limit must be an integer from 1 to 12")
  const n=rows.length*rows[0].length
  for(const a of [on,off])check(Array.isArray(a)&&a.length<=n&&new Set(a).size===a.length&&
    Array.from(a).every(p=>integer(p,1,n)),"Use distinct 1-based stitch IDs")
  const forced=new Set(on),banned=new Set(off)
  check(!on.some(p=>banned.has(p)),"A stitch cannot be both required and blocked")
  return {forced,banned,w:rows[0].length,s:" "+rows.join("").split("").reverse().join(""),limit}
}

// Replay both yarns along the helix. The active yarn is always secured.
function measure(catches,{forced,banned,w,s,limit}){
  const used=new Set(catches), conflicts=[]
  let a=0,b=0,longest=0,stack=0,near=0
  for(let p=1;p<s.length;p++){
    const take=used.has(p)
    check(take?!banned.has(p):!forced.has(p),"Lock mismatch")
    a=take||s[p]==="A"?0:a+1
    b=take||s[p]==="B"?0:b+1
    longest=Math.max(longest,a,b)
    if(take)for(let d=w-1;d<=w+1;d++)if(used.has(p-d)){
      conflicts.push([p-d,p])
      if(d===w)stack++
      else near++
    }
  }
  check(longest<=limit&&used.size===catches.length,"Invalid catch plan")
  return {catches,longest,score:2*stack+near,stack,near,conflicts}
}
export function audit(input,catches){
  const context=validate(input)
  check(Array.isArray(catches)&&Array.from(catches).every((p,j)=>integer(p,1,context.s.length-1)&&(!j||p>catches[j-1])),"Use sorted catch IDs")
  return measure(catches,context)
}

// A segment consists of unforced stitches of one colour. The sites just
// outside are supports. Shortest paths use jumps of at most limit+1.
function segment(start,n,{limit,banned}){
  const end=n+1,D=limit+1,dist=new Int32Array(end+1),paths=new Int32Array(end+1)
  paths[end]=1
  const next=Array.from({length:end},()=>[])
  for(let p=n;p>=0;p--){
    dist[p]=end+1
    if(p&&banned.has(start+p-1))continue
    for(let j=p+1;j<=Math.min(p+D,end);j++){
      if(dist[j]+1<dist[p]){
        dist[p]=dist[j]+1
        paths[p]=0
        next[p].length=0
      }
      if(dist[j]+1===dist[p]){
        paths[p]=Math.min(4097,paths[p]+paths[j])
        next[p].push(j)
      }
    }
  }
  check(paths[0]>0,"Missing blocked witness")
  const k=dist[0]-1
  const greedy=[],balanced=[]
  let g=0,b=0
  for(let j=1;j<=k;j++){
    g=next[g].at(-1)
    const target=j*end/(k+1)
    b=next[b].reduce((x,y)=>Math.abs(x-target)<=Math.abs(y-target)?x:y)
    greedy.push(start+g-1);balanced.push(start+b-1)
  }
  function alternatives(){
    const out=[]
    for(let rank=0;rank<paths[0];rank++){
      let p=0,id=rank
      const choice=[]
      while(p<end){
        for(const j of next[p]){
          if(id<paths[j]){p=j;break}
          id-=paths[j]
        }
        if(p<end)choice.push(start+p-1)
      }
      out.push(choice)
    }
    return out
  }
  return {greedy,balanced,count:paths[0],alternatives}
}

const budget=Symbol("secondary budget")
function cap(ok){if(!ok)throw budget}
// Pair interactions between choices. A fixed catch is a one-state
// variable folded into a unary term, or a constant if both are fixed.
function optimize(parts,w,n,stats){
  stats.variables=parts.filter(p=>p.count>1).length
  let total=0,constant=0
  const vars=[],sites=Array(n+1),factors=[],pairs=new Map()
  const space=size=>{
    stats.cells+=size
    cap(stats.cells<=1500000)
    return new Int32Array(size)
  }
  for(const part of parts){
    if(part.count===1){
      for(const p of part.greedy)sites[p]={id:-1,states:[0]}
      continue
    }
    total+=part.count*part.greedy.length
    cap(total<=200000&&part.count<=4096&&vars.length<1500)
    const values=part.alternatives(),id=vars.length,cost=space(values.length)
    vars.push({values,cost,size:values.length})
    factors.push({ids:[id],cost})
    for(let j=0;j<values.length;j++)for(const p of values[j]){
      sites[p]??={id,states:[]}
      sites[p].states.push(j)
    }
  }
  for(let p=1;p<=n;p++){
    const a=sites[p]
    if(!a)continue
    for(let d=w-1;d<=w+1;d++){
      const b=sites[p+d]
      if(!b)continue
      const weight=d===w?2:1
      stats.pairs+=a.states.length*b.states.length
      cap(stats.pairs<=8000000)
      if(a.id<0&&b.id<0){constant+=weight;continue}
      if(a.id<0||b.id<0){
        const v=a.id<0?b:a
        for(const j of v.states)vars[v.id].cost[j]+=weight
      }else if(a.id===b.id){
        const seen=new Set(a.states)
        for(const j of b.states)if(seen.has(j))vars[a.id].cost[j]+=weight
      }else{
        const key=a.id*vars.length+b.id,size=vars[b.id].size
        if(!pairs.has(key)){
          const f={ids:[a.id,b.id],cost:space(vars[a.id].size*size)}
          pairs.set(key,f);factors.push(f)
        }
        const cost=pairs.get(key).cost
        for(const j of a.states)for(const k of b.states)cost[j*size+k]+=weight
      }
    }
  }
  // Eliminate the variable with the smallest current joint table. Each
  // message carries the minimum cost and the number of ways to realize it.
  const buckets=vars.map(()=>new Set())
  function insert(f){for(const id of f.ids)buckets[id].add(f)}
  for(const f of factors)insert(f)
  const active=new Set(vars.keys()),history=[],state=new Int32Array(vars.length)
  const sizeOf=ids=>ids.reduce((m,x)=>m*vars[x].size,1)
  function index(ids){
    let k=0
    for(const id of ids)k=k*vars[id].size+state[id]
    return k
  }
  const priorities=new Map()
  function refresh(id){
    const union=new Set()
    for(const f of buckets[id])for(const j of f.ids)union.add(j)
    union.delete(id)
    const ids=[...union]
    priorities.set(id,{ids,size:sizeOf(ids)*vars[id].size})
  }
  for(const id of active)refresh(id)
  let ties=1n
  while(active.size){
    let v
    for(const j of active)if(v===undefined||priorities.get(j).size<priorities.get(v).size)v=j
    const {ids,size}=priorities.get(v),incident=[...buckets[v]]
    stats.steps=Math.min(6000001,stats.steps+size*incident.length)
    cap(stats.steps<=6000000)
    const count=sizeOf(ids),cost=space(count),ways=Array(count),choice=new Int32Array(count)
    for(let k=0;k<count;k++){
      let tmp=k
      for(let l=ids.length-1;l>=0;l--){
        const id=ids[l],s=vars[id].size
        state[id]=tmp%s;tmp=Math.floor(tmp/s)
      }
      let best=Infinity,num=0n
      for(let j=0;j<vars[v].size;j++){
        state[v]=j
        let sum=0,mult=1n
        for(const f of incident){
          const at=index(f.ids)
          sum+=f.cost[at]
          if(f.ways)mult*=f.ways[at]
        }
        if(sum<best){best=sum;num=mult;choice[k]=j}
        else if(sum===best)num+=mult
      }
      cost[k]=best;ways[k]=num
    }
    history.push({v,ids,choice})
    for(const f of incident)for(const j of f.ids)buckets[j].delete(f)
    active.delete(v)
    if(ids.length){
      insert({ids,cost,ways})
      for(const j of ids)refresh(j)
    }else{constant+=cost[0];ties*=ways[0]}
  }
  for(const {v,ids,choice} of history.reverse())state[v]=choice[index(ids)]
  let j=0
  const catches=parts.flatMap(p=>p.count===1?p.greedy:vars[j].values[state[j++]])
  return {catches,score:constant,ties:String(ties)}
}

export function solve(input){
  const context=validate(input)
  const {forced,banned,s,w,limit}=context
  const stats={variables:0,cells:0,pairs:0,steps:0}
  const parts=[]
  let blocked=0
  for(let p=1;p<s.length;p++){
    blocked=banned.has(p)?(s[p]===s[p-1]?blocked+1:1):0
    if(blocked>limit)return {input,status:"impossible",reason:"blocked",witness:[p-limit,p],
      plan:null,greedy:null,balanced:null,ties:null,stats}
  }
  for(let p=1;p<s.length;){
    if(forced.has(p)){
      parts.push({count:1,greedy:[p],balanced:[p]});p++
      continue
    }
    const start=p++
    while(p<s.length&&!forced.has(p)&&s[p]===s[start])p++
    if(p-start>limit)parts.push(segment(start,p-start,context))
  }
  const greedy=measure(parts.flatMap(p=>p.greedy),context)
  const balanced=measure(parts.flatMap(p=>p.balanced),context)
  const base={input,greedy,balanced,stats}
  try{
    const result=optimize(parts,w,s.length-1,stats)
    const plan=measure(result.catches,context)
    check(plan.score===result.score&&plan.score<=Math.min(greedy.score,balanced.score)&&
      plan.catches.length===greedy.catches.length,"Optimization mismatch")
    return {...base,status:"exact",reason:null,plan,ties:result.ties}
  }catch(e){
    if(e!==budget)throw e
    return {...base,status:"limited",reason:"budget",plan:greedy.score<balanced.score?greedy:balanced,ties:null}
  }
}
