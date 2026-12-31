// Only called with a replayed chart. No user strings go into SVG markup.
export function printChart({input,plan,status}){
  if(!plan)throw Error("No feasible chart to print")
  const {rows,limit}=input, w=rows[0].length,h=rows.length
  const cell=Math.max(21,Math.ceil(620/w)), width=cell*w+80, height=cell*h+192
  const dark="#123d40",light="#fff8e9",parts=[
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" font-family="sans-serif" fill="'+dark+'">',
    '<title>FloatStagger printable catch chart</title>',
    '<rect width="100%" height="100%" fill="white"/>'
  ]
  function text(x,y,size,label,anchor="start"){
    parts.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+anchor+'">'+label+'</text>')
  }
  text(24,34,25,'FloatStagger')
  text(width-24,33,16,w+' stitches × '+h+' rounds   /   '+plan.catches.length+' catches   /   limit '+limit+'   /   score '+plan.score,"end")
  text(24,60,15,'A light · B dark     |     Dot = catch the unused yarn     |     Diamond = required catch     |     × = blocked')
  text(24,82,15,'Start at the bottom right. Work right to left, then up. Secure both yarns at the chart ends.')
  const pins=new Set(input.on),off=new Set(input.off),catchAt=new Set(plan.catches)
  for(let r=0;r<h;r++){
    const y=102+r*cell
    text(width-32,y+cell/2+5,14,h-r,"middle")
    for(let j=0;j<w;j++){
      const p=(h-r)*w-j, x=24+j*cell, a=rows[r][j]==="A"
      const ink=a?dark:light, bg=a?light:dark
      parts.push('<rect x="'+x+'" y="'+y+'" width="'+cell+'" height="'+cell+'" stroke="#859996" stroke-width=".7" fill="'+bg+'"/>')
      if(pins.has(p)||catchAt.has(p)||off.has(p)){
        parts.push('<g transform="translate('+(x+cell/2)+' '+(y+cell/2)+') scale('+(cell/20)+')" fill="'+ink+'">')
        parts.push(pins.has(p)?'<path d="M0 -7L7 0 0 7 -7 0Z"/>':off.has(p)?'<path d="M-5 -5L5 5M-5 5L5 -5" stroke="'+ink+'" stroke-width="2"/>':'<circle r="4.3"/>','</g>')
      }
    }
  }
  for(let k=1;k<=w;k++){
    const x=24+(w-k)*cell
    if(k%5===0||k===1)text(x+cell/2,height-68,14,k,"middle")
    if(k%5===0&&k<w)parts.push('<path d="M'+x+' 102v'+cell*h+'" stroke="#b77645" stroke-width="1.4"/>')
  }
  text(24,height-37,15,status==="exact"?"Minimum catches and lowest alignment score.":"Search limit reached. Minimum catches only. Alignment may improve.")
  text(24,height-15,14,'Floats span the round marker. Check tension on a swatch.   ·   FloatStagger / MIT')
  return parts.join("\n")+"\n</svg>\n"
}
