import {parse} from "./parse.mjs"
import { cases } from './cases.mjs'
import { solve, svg } from './engine.mjs'

const $ = selector => document.querySelector(selector)
const all = selector => document.querySelectorAll(selector)
const grid = $('#grid'), scroller = $('#scroll')
const icons = {
  down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
  paste:'M8 5H4v16h16V5h-4M8 3h8v4H8zM8 12h8M8 16h5',
  undo:'M3 10h11a7 7 0 010 14M9 4l-6 6 6 6',
  in:'M20 20l-5-5M10 3a7 7 0 100 14 7 7 0 000-14M10 7v6m-3-3h6',
  out:'M20 20l-5-5M10 3a7 7 0 100 14 7 7 0 000-14M7 10h6',
  pen:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4',
  block:'M5 5l14 14M5 19L19 5', minus:'M6 12h12', plus:'M6 12h12M12 6v12',
  left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6'
}
all('[data-icon]').forEach(el => {
  el.innerHTML = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+icons[el.dataset.icon]+'"/></svg>'
})

const words = {
  sub:['Stranded knitting in the round','双色提花圈织'],
  lang:['简体中文','English'], json:['Save JSON','保存 JSON'],svg:['Print SVG','打印版 SVG'],
  pattern:['Pattern','图案'],paste:['Paste chart','粘贴图解'],limit:['Max float','最长浮线'],sts:['stitches','针'],
  minus:['Decrease limit','缩短浮线'],plus:['Increase limit','加长浮线'],
  chart:['Stitch chart','针目图'],undo:['Undo edit','撤销编辑'],zoomIn:['Zoom in','放大'],zoomOut:['Zoom out','缩小'],
  mode:['Editing tool','编辑工具'],color:['Flip A/B','换色 A/B'],pin:['Pin','固定'],block:['Block','禁用'],
  colorHelp:['Tap a stitch to change its colour.','点按针目切换颜色。'],
  onHelp:['Tap to require a catch. Tap again to release.','点按强制带线，再次点按取消。'],
  offHelp:['Tap to forbid a catch. Tap again to release.','点按禁止带线，再次点按取消。'],
  a:['Yarn A','线 A'],b:['Yarn B','线 B'],catch:['Catch','带线'],direction:['← Start at bottom right','← 从右下角开始'],
  guide:['Round guide','逐圈织法'],round:['Round','第'],prev:['Previous round','上一圈'],next:['Next round','下一圈'],
  results:['Catch plan','带线方案'],method:['Method','方法'],catches:['Catches','带线'],stack:['Stacks','重叠'],score:['Score','得分'],
  plan:['This plan','本方案'],greedy:['Greedy','贪心'],balanced:['Balanced','均分'],
  exact:['✓ Optimal','✓ 已求最优'],limited:['Search limit','搜索受限'],impossible:['No solution','无解'],
  longest:['Longest float','最长浮线'],near:['Near pairs','相邻对数'],
  notes:['How to knit','编织说明'],
  how:['Start at stitch 1 on the bottom right. Knit each round right to left. At each dot or diamond, catch the unused yarn behind the stitch. Keep the fabric spread and check tension on a swatch.','从右下角第 1 针起，每圈从右往左织。遇到圆点或菱形时，将暂时不用的线压在该针背面。保持织物自然展开，先织小样检查松紧。'],
  model:['Carry both yarns throughout. The limit counts consecutive stitches where a yarn floats free, even across the round marker. Secure both yarns before and after the chart.','两根线全程随织。浮线长度是某根线连续未被固定的针数，跨圈仍接着计数。图解开始和结束时都要固定两根线。'],
  scoring:['How scores work','评分方式'],
  formula:['Minimise catches first, then reduce the score. For a round of W stitches, catches W stitches apart form a stack worth 2 points. A gap of W − 1 or W + 1 adds 1 point. Lower is better. Greedy places catches late. Balanced aims for even spacing. The score estimates alignment only.','先尽量减少带线次数，再降低得分。每圈 W 针时，间隔 W 针的两个带线点重叠，计 2 分。间隔 W − 1 或 W + 1 针计 1 分。分数越低越好。贪心法尽量推迟带线，均分法尽量平均分布。评分仅描述位置关系。'],
  controls:['Editing & keyboard','编辑与键盘'],
  keys:['Use Pin to require a catch or Block to forbid one. Apply the same tool again to clear the mark. Use the arrow keys to move between stitches and Enter or Space to edit. Home and End jump to the edges. Select a round number to follow it.','固定表示必须带线，禁用表示不能带线。重复使用同一工具即可取消标记。用方向键移动，回车或空格编辑，Home 和 End 跳到两端。选择圈号即可跟织。'],
  privacy:['Works offline · Edits stay in this tab until reload.','可离线使用 · 本页刷新后将清空编辑。'],
  license:['MIT License','MIT 许可证'],
  input:['Paste 1–100 equal rows, each 6–200 letters A or B. Enter the top row first, from left to right. Plain rows clear locks. To restore locks and the limit, paste saved JSON. Scores are recalculated.','粘贴 1 至 100 行等长的图案，每行 6 至 200 个 A 或 B。从最上行开始，从左往右输入。纯文本会清除标记。粘贴已保存的 JSON 可恢复标记和长度限制，评分会重新计算。'],
  cancel:['Cancel','取消'],apply:['Use chart','应用图解'],custom:['Edited chart','自定义图解'],
  invalid:['Use equal rows of 6–200 A/B stitches, up to 100 rows.','请输入不超过 100 行等长的图案，每行 6 至 200 个 A 或 B。'],
  range:['Enter a whole number from 1 to 12. The last valid limit is still in use.','请输入 1 至 12 的整数。当前仍使用上次的有效值。'],
  budget:['Search budget reached. The catch count is minimal. The lowest score and number of optimal plans are unknown.','达到搜索上限。带线次数已最少，最低得分和最优方案总数未知。'],
  none:['No catches this round.','本圈无需带线。'],free:['Use Block again to clear a crossed stitch.','用禁用工具再次点按打叉的针目即可取消禁用。']
}

let lang = 'en', result = solve(cases[0].input), preset = 0, round = 1, cursor = 1, tool = 'color', zoom = 17
const history = []
const tr = (en, zh) => lang === 'en' ? en : zh
const t = key => tr(...words[key])
const size = () => [result.input.rows[0].length,result.input.rows.length]
const roundText = n => tr('Round '+n,'第 '+n+' 圈')
const position = (p,w) => roundText(Math.ceil(p/w))+tr(', stitch ',' 第 ')+((p-1)%w+1)+tr('',' 针')
const field = (id, text) => {
  const node = $('#'+id)
  node.hidden = !text
  node.textContent = text
}
function translate(){
  document.documentElement.lang = tr('en','zh-Hans')
  document.title = 'FloatStagger · '+t('sub')
  all('[data-t]').forEach(node => node.textContent = t(node.dataset.t))
  for(const id of ['minus','plus','undo','zoomIn','zoomOut','prev','next','mode','preset']){
    const node = $('#'+id)
    node.title = t(id==='preset'?'pattern':id)
    node.setAttribute('aria-label',node.title)
  }
  grid.setAttribute('aria-label',t('chart'))
  $('#lang').textContent = t('lang')
  $('#lang').lang = tr('zh-Hans','en')
  choose(tool)
}
function choose(value){
  tool = value
  all('[data-tool]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.tool===tool)))
  $('#help').textContent = t(tool+'Help')
}
function render(reset=false){
  const {input,plan,witness} = result
  const [w,h] = size()
  $('#preset').replaceChildren(...cases.map((c,i) => new Option(c[lang],i)))
  if(preset===-1) $('#preset').add(new Option(t('custom'),-1))
  $('#preset').value = preset
  $('#limit').value = input.limit
  field('error','')
  $('#minus').disabled = input.limit===1
  $('#plus').disabled = input.limit===12
  $('#undo').disabled = !history.length
  $('#svg').disabled = !plan
  $('#size').textContent = w+' × '+h
  $('#round').replaceChildren(...Array.from({length:h},(_,i)=>new Option(roundText(i+1),i+1)))
  const selected = new Set(plan?.catches), on = new Set(input.on), off = new Set(input.off)
  let html = ''
  input.rows.forEach((row,r)=>{
    const n = h-r
    html += '<div role="row" data-round="'+n+'">'
    for(let col=0;col<w;col++){
      const p = n*w-col
      const bad = witness && p>=witness[0] && p<=witness[1]
      const mark = on.has(p)?'pinned':off.has(p)?'blocked':selected.has(p)?'hit':''
      const label = position(p,w)+' · '+row[col]+(mark?' · '+t({pinned:'pin',blocked:'block',hit:'catch'}[mark]):'')
      html += '<button role="gridcell" tabindex="'+(p===cursor?0:-1)+'" data-id="'+p+'" class="cell '+row[col].toLowerCase()+' '+mark+(bad?' bad':'')+'" title="'+label+'" aria-label="'+label+'"></button>'
    }
    html += '<button role="gridcell" tabindex="-1" class="rownum" aria-label="'+roundText(n)+'">'+n+'</button></div>'
  })
  html += '<div aria-hidden="true" class="axis">'
  for(let i=w;i>=1;i--) html+='<span>'+(i%5===0||i===1?i:'')+'</span>'
  html+='</div>'
  grid.style.setProperty('--width',w)
  grid.innerHTML = html
  setZoom(zoom)
  showRound(round,false)
  compare()
  if(reset){
    scroller.scrollTop=scroller.scrollHeight
    scroller.scrollLeft=scroller.scrollWidth
  }
}
function setZoom(n){
  zoom=n
  grid.style.setProperty('--cell',zoom+'px')
  $('#zoomOut').disabled=zoom<=11
  $('#zoomIn').disabled=zoom>=41
}
function compare(){
  const {plan,greedy,reason,status,witness,ties}=result
  $('#status').dataset.status=status
  $('#status').textContent=t(status)
  $('#comparison').hidden=!plan
  $('#numbers').hidden=!plan
  let warning=''
  if(reason==='budget') warning=t('budget')
  if(witness){
    const span = witness.map(p=>position(p,size()[0])).join(' → ')
    warning=tr('Too many consecutive blocked stitches. ','连续禁用的针目过多。')+span+'. '+t('free')
  }
  field('warning',warning)
  $('#summary').textContent=''
  $('#ties').textContent=''
  if(!plan){
    $('#numbers').replaceChildren()
    $('tbody').replaceChildren()
    return
  }
  $('#numbers').innerHTML = [[plan.catches.length,'catches'],[plan.longest,'longest'],[plan.score,'score']].map(([n,key])=>'<div><strong>'+n+'</strong>'+t(key)+'</div>').join('')
  $('tbody').innerHTML=['plan','greedy','balanced'].map(key=>{
    const p=result[key]
    return '<tr><td>'+t(key)+'</td><td>'+p.catches.length+'</td><td>'+p.stack+'</td><td>'+p.score+'</td></tr>'
  }).join('')
  const delta=greedy.score-plan.score
  $('#summary').textContent=delta?tr('Same catch count. Score down by '+delta+'.','与贪心法带线次数相同，得分降低 '+delta+' 分。'):tr('This plan matches the greedy score.','本方案与贪心法得分相同。')
  const count=ties && BigInt(ties).toLocaleString(tr('en-AU','zh-CN'))
  if(ties) $('#ties').textContent=ties==='1'?tr('One optimal arrangement.','仅有一种最优排法。'):tr(count+' equally optimal arrangements.', '共有 '+count+' 种最优排法。')
}

function showRound(n,scroll=true){
  const [w,h]=size()
  round=n
  $('#round').value=n
  $('#prev').disabled=n===1
  $('#next').disabled=n===h
  $('.current')?.classList.remove('current')
  const row=$('[data-round="'+n+'"]')
  row.classList.add('current')
  if(scroll){
    const y=row.getBoundingClientRect().top-scroller.getBoundingClientRect().top
    if(y<0||y+row.offsetHeight>scroller.clientHeight)scroller.scrollTop+=y-scroller.clientHeight/2
  }
  const worked=Array.from(result.input.rows[h-n]).reverse().join('')
  $('#runs').innerHTML=worked.match(/A+|B+/g).map(s=>'<span class="'+s[0].toLowerCase()+'">'+s[0]+' × '+s.length+'</span>').join('')
  let text=t('impossible')+'. '+t('free')
  if(result.plan){
    const local=result.plan.catches.filter(p=>p>(n-1)*w&&p<=n*w).map(p=>p-(n-1)*w)
    text=['A','B'].map(yarn=>{
      const stitches=local.filter(i=>worked[i-1]!==yarn)
      if(!stitches.length) return ''
      return tr('Catch '+yarn+' at '+stitches.join(', ')+'.','第 '+stitches.join('、')+' 针带 '+yarn+' 线。')
    }).filter(Boolean).join(' ')||t('none')
  }
  $('#instructions').textContent=text
}
function edit(input,index=-1,reset=false){
  const updated=solve(input)
  history.push({input:result.input,preset,round,cursor})
  if(history.length>50)history.shift()
  result=updated
  preset=index
  if(reset){round=1;cursor=1}
  render(reset)
}
function changeStitch(p){
  const [w,h]=size()
  const input=structuredClone(result.input)
  round=Math.ceil(p/w)
  cursor=p
  if(tool==='color'){
    const col=round*w-p
    const row=input.rows[h-round]
    input.rows[h-round]=row.slice(0,col)+(row[col]==='A'?'B':'A')+row.slice(col+1)
  }else{
    const add=!input[tool].includes(p)
    for(const key of ['on','off']) input[key]=input[key].filter(x=>x!==p)
    if(add) input[tool].push(p)
  }
  edit(input)
  move(p)
}
function move(p){
  grid.querySelector('[tabindex="0"]').tabIndex=-1
  cursor=p
  const node=$('[data-id="'+p+'"]')
  node.tabIndex=0
  node.focus({preventScroll:true})
  node.scrollIntoView({block:'nearest',inline:'nearest'})
}
grid.addEventListener('click',event=>{
  if(event.target.dataset.id) changeStitch(Number(event.target.dataset.id))
  if(event.target.classList.contains('rownum'))showRound(Number(event.target.parentNode.dataset.round))
})
grid.addEventListener('keydown',event=>{
  const p=Number(event.target.dataset.id)
  if(!p)return
  const [w,h]=size(), row=Math.ceil(p/w)
  const next={Home:row*w, End:(row-1)*w+1, ArrowLeft:Math.min(p+1,row*w),
    ArrowRight:Math.max(p-1,(row-1)*w+1),ArrowUp:p+w,ArrowDown:p-w}[event.key]
  if(next===undefined)return
  event.preventDefault()
  if(next>=1&&next<=w*h)move(next)
})
$('#lang').onclick=()=>{
  lang=tr('zh','en')
  translate()
  render()
}
$('#undo').onclick=()=>{
  if(!history.length)return
  const prior=history.pop()
  result=solve(prior.input)
  round=prior.round
  preset=prior.preset
  cursor=prior.cursor
  render()
  showRound(round)
}
$('#preset').onchange=e=>{
  const index=Number(e.target.value)
  if(index>=0)edit(cases[index].input,index,true)
}
$('#paste').onclick=()=>{
  $('#rows').value=result.input.rows.join('\n')
  field('issue','')
  $('#editor').showModal()
  $('#rows').select()
}
$('#cancel').onclick=()=>$('#editor').close()
$('#form').onsubmit=e=>{
  e.preventDefault()
  const text=$('#rows').value.trim()
  if(text.startsWith('{')){
    try{
      if(text.length>4194304) throw Error('size')
      const value=parse(text)
      edit(value.input??value,-1,true)
      $('#editor').close()
    }catch{
      field('issue',tr('Use a saved chart or input JSON, up to 4 million characters.','请粘贴已保存的图解或输入 JSON，最多约 400 万字符。'))
    }
    return
  }
  const rows=$('#rows').value.trim().toUpperCase().split(/\r?\n/).map(row=>row.trim())
  if(rows.length>100||!rows.every(row=>row.length===rows[0].length&&/^[AB]{6,200}$/.test(row))){
    field('issue',t('invalid'))
    return
  }
  edit({rows,limit:result.input.limit,on:[],off:[]},-1,true)
  $('#editor').close()
}
function limitChange(limit){
  if(!Number.isInteger(limit)||limit<1||limit>12){
    field('error',t('range'))
    return
  }
  field('error','')
  if(limit!==result.input.limit) edit({...result.input,limit})
  else $('#limit').value=limit
}
$('#limit').oninput=e=>field('error',e.target.validity.valid && e.target.value ? '' : t('range'))
$('#limit').onchange=e=>limitChange(e.target.valueAsNumber)
$('#limit').onkeydown=e=>{
  if(e.key==='Enter') limitChange(e.target.valueAsNumber)
}
$('#minus').onclick=()=>limitChange(result.input.limit-1)
$('#plus').onclick=()=>limitChange(result.input.limit+1)
$('#prev').onclick=()=>showRound(round-1)
$('#next').onclick=()=>showRound(round+1)
$('#round').onchange=e=>showRound(Number(e.target.value))
function resize(delta){
  const left=scroller.scrollWidth-scroller.scrollLeft-scroller.clientWidth
  setZoom(zoom+delta)
  scroller.scrollLeft=scroller.scrollWidth-scroller.clientWidth-left
  showRound(round)
}
$('#zoomIn').onclick=()=>resize(6)
$('#zoomOut').onclick=()=>resize(-6)
all('[data-tool]').forEach(node=>node.onclick=()=>choose(node.dataset.tool))

function download(data,type,extension){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([data],{type}))
  link.download='floatstagger.'+extension
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
$('#json').onclick=()=>download(JSON.stringify(result)+'\n','application/json','json')
$('#svg').onclick=()=>download(svg(result),'image/svg+xml','svg')
translate()
render(true)
