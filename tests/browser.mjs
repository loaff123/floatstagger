import {chromium} from "playwright"
import {createServer} from "node:http"
import {mkdirSync,readFileSync} from "node:fs"
import {resolve} from "node:path"
import {createRequire} from "node:module"
import {execFileSync} from "node:child_process"
import assert from "node:assert/strict"
import {cases} from "../cases.mjs"

const dir=resolve(process.env.CAPTURE||"dist/shots")
mkdirSync(dir,{recursive:true})
const root=resolve(process.env.STATIC_ROOT||".")
const files=["index.html","style.css","app.mjs","engine.mjs","cases.mjs","print.mjs","parse.mjs","LICENSE"]
const disk=f=>readFileSync(resolve(root,f))
const prefix="/floatstagger/"
let url=process.argv[2], server
if(!url){
  server=createServer((req,res)=>{
    const f=req.url.slice(prefix.length)||"index.html"
    if(!req.url.startsWith(prefix)||!files.includes(f))return res.writeHead(404).end()
    const mime=f.endsWith(".mjs")?"text/javascript":f==="LICENSE"?"text/plain":f.endsWith(".css")?"text/css":"text/html"
    res.writeHead(200,{"Content-Type":mime+";charset=utf-8"}).end(disk(f))
  })
  await new Promise(done=>server.listen(0,"127.0.0.1",done))
  url="http://127.0.0.1:"+server.address().port+prefix
}
assert.equal(new URL(url).pathname,prefix)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"})
console.log("Chromium", browser.version(),process.argv[2]||prefix)
try{
 await Promise.all([1280,390,320].map(async width=>{
  const page=await browser.newPage({viewport:{width,height:width>500?950:844},isMobile:width<500,hasTouch:width<500})
  const errors=[],seen=new Set(), checks=[]
  page.setDefaultTimeout(45000)
  page.on("pageerror",e=>errors.push(e.message))
  page.on("console",m=>{if(["error","warning"].includes(m.type()))errors.push(m.text())})
  page.on("requestfailed",r=>errors.push(r.url()))
  page.on("response",r=>{
    const name=r.url().slice(url.length)||"index.html"
    if(!r.ok()||!r.url().startsWith(url)||!files.includes(name))errors.push(r.url())
    else{
      seen.add(name)
      checks.push(r.body().then(b=>b.equals(disk(name))||name).catch(e=>e.message))
    }
  })
  const get=id=>page.locator("#"+id)
  const shot=async label=>page.screenshot({path:resolve(dir,width+"-"+label+".png"),fullPage:true})
  let scans=0,replays=0
  async function audit(){
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    const violations=await page.evaluate(async()=>(await axe.run()).violations.map(v=>[v.id,v.impact,v.nodes.map(n=>n.target)]))
    assert.deepEqual(violations,[])
    scans++
  }
  async function download(label,expected){
    const file=resolve(dir,width+"-"+label+".json")
    const [dl]=await Promise.all([page.waitForEvent("download"),get("json").click()])
    await dl.saveAs(file)
    const data=JSON.parse(readFileSync(file))
    assert.deepEqual(data.input,expected)
    assert.equal(execFileSync(process.execPath,["cli.mjs","--verify",file],{encoding:"utf8"}).trim(),"Verified")
    replays++
  }
  const choose=async i=>get("preset").selectOption(String(i))
  const stitch=i=>page.locator('[data-id="'+i+'"]')
  const tool=id=>page.locator('[data-tool="'+id+'"]').click()
  const status=async s=>assert.equal(await get("status").getAttribute("data-status"),s)
  async function print(input){
    const [dl]=await Promise.all([page.waitForEvent("download"),get("svg").click()])
    const s=readFileSync(await dl.path(),"utf8")
    assert.equal(s,execFileSync(process.execPath,["cli.mjs","--svg"],{input:JSON.stringify(input),encoding:"utf8"}))
    const report=await page.evaluate(data=>{
      const d=new DOMParser().parseFromString(data,"image/svg+xml")
      return [d.documentElement.tagName,d.querySelectorAll("rect").length,!!d.querySelector("script, image, a, parsererror")]
    },s)
    assert.deepEqual(report,["svg",input.rows.length*input.rows[0].length+1,false])
  }
  await page.goto(url,{waitUntil:"networkidle"})
  assert.equal(await page.locator("html").getAttribute("lang"),"en")
  await page.addScriptTag({path:createRequire(import.meta.url).resolve("axe-core/axe.min.js")})
  await status("exact")
  await shot("demo");await audit()
  await download("demo",cases[0].input)
  await print(cases[0].input)
  await choose(1)
  await get("next").click()
  assert.equal(await get("round").inputValue(),"2")
  await get("round").selectOption("18")
  assert(await get("next").isDisabled())
  await shot("cuff")
  await download("cuff",cases[1].input)
  await choose(2)
  await stitch(1).press("ArrowLeft")
  assert(await stitch(2).evaluate(n=>n===document.activeElement))
  await page.keyboard.press("Home")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("End")
  assert(await stitch(9).evaluate(n=>n===document.activeElement))
  await page.keyboard.press("Space")
  await download("flip",{...cases[2].input,rows:["AABBAAAB","AAAABBAA"]})
  await get("undo").click()
  await tool("on")
  await stitch(1).press("Enter")
  await download("pinned",{...cases[2].input,on:[1]})
  await tool("off")
  if(width<500)await stitch(1).tap()
  else await stitch(1).click()
  await download("blocked",{...cases[2].input,off:[1]})
  await get("zoomIn").click();await get("zoomOut").click()
  await choose(3)
  await download("stripes",cases[3].input)
  await choose(4)
  await status("impossible");assert(await get("svg").isDisabled())
  assert.equal(await page.locator(".bad").count(),5)
  await download("impossible",cases[4].input)
  await audit()
  await tool("off");await stitch(9).click()
  await status("exact")
  await get("lang").click()
  await choose(0)
  await page.evaluate(()=>scrollTo(0,0))
  assert.match(await page.locator("html").getAttribute("lang"),/^zh/)
  await shot("zh");await audit()
  await get("limit").fill("13");await get("limit").press("Enter")
  assert(await get("error").isVisible())
  await get("limit").fill("6");await get("limit").press("Enter")
  await get("paste").click();await get("rows").fill("AAA\nZ")
  await get("apply").click();assert(await get("issue").isVisible())
  await get("rows").fill("A".repeat(196))
  await get("apply").click()
  await status("limited")
  assert(await get("warning").isVisible())
  const big={rows:["A".repeat(196)],limit:6,on:[],off:[]}
  await download("limited",big)
  await print(big)
  await page.locator("summary").first().press("Space")
  await audit()
  const saved=JSON.parse(readFileSync(resolve(dir,width+'-pinned.json')))
  saved.plan.score=9999
  await get("paste").click()
  await get("rows").fill('{"rows":["AAAAAA"],"on":[],"off":[],"limit":1,"limit":2}')
  await get("apply").click();assert(await get("issue").isVisible())
  await get("rows").fill(JSON.stringify(saved))
  await get("apply").click()
  await download("restored",saved.input)
  await page.reload({waitUntil:"networkidle"})
  assert.equal(await get("preset").inputValue(),"0")
  const license=await page.locator('a[download="LICENSE.txt"]').evaluate(async a=>{
    const response=await fetch(a.href)
    return response.ok ? Array.from(new Uint8Array(await response.arrayBuffer())) : []
  })
  assert(Buffer.from(license).equals(disk("LICENSE")))
  assert.deepEqual(seen,new Set(files))
  assert.deepEqual((await Promise.all(checks)).filter(x=>x!==true),[])
  assert.deepEqual(errors,[])
  console.log({width,scans,replays,files:files.length,errors})
  await page.close()
 }))
} finally {await browser.close();server?.close()}
