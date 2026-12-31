import {parse} from "./parse.mjs"
import {openSync,readSync,closeSync} from "node:fs"
import {solve,audit,svg} from "./engine.mjs"
import {isDeepStrictEqual} from "node:util"
import {cases} from "./cases.mjs"

function read(path,mib=2){
  const fd=path?openSync(path,"r"):0, chunks=[]
  try{
    let bytes=0
    for(;;){
      const chunk=Buffer.alloc(65536)
      const n=readSync(fd,chunk)
      if(!n)break
      if((bytes+=n)>mib*1024*1024)throw Error("Input exceeds "+mib+" MiB")
      chunks.push(chunk.subarray(0,n))
    }
    const text=new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))
    return parse(text)
  }finally{if(path)closeSync(fd)}
}

try{
  const [op,file,...extra]=process.argv.slice(2)
  if(extra.length||file!==undefined&&!["--verify","--audit","--svg"].includes(op))
    throw Error("Use [input.json | --example | --verify report.json | --svg input.json | --audit event.json]")
  if(op==="--batch"){
    const data=read()
    if(!Array.isArray(data)||data.length>1000)throw Error("Expected array of up to 1000 charts")
    console.log(JSON.stringify(data.map(solve)))
  }else if(op==="--verify"){
    const report=read(file,16)
    if(!isDeepStrictEqual(report,solve(report.input)))throw Error("Report differs from replay")
    console.log("Verified")
  }else if(op==="--audit"){
    const data=read(file)
    if(Object.keys(data).sort().join()!=="catches,input")throw Error("Use input and catches")
    console.log(JSON.stringify(audit(data.input,data.catches)))
  }else if(op==="--svg")process.stdout.write(svg(solve(read(file))))
  else if(op==="--example")console.log(JSON.stringify(cases[0].input,null,2))
  else console.log(JSON.stringify(solve(op?read(op==="-"?undefined:op):cases[0].input)))
}catch(e){console.error(e.message);process.exitCode=1}
