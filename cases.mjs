// Original eight-point star repeat, viewed from the right side.
const half=[
  'ABABABABABABABABAB',
  'AAABAAAAABAAAABAAA',
  'AAAAAAAABBAAAAAAAA',
  'AABAAAABBBBAAAABAA',
  'AAABBAABBBBAABBAAA',
  'AAABBBAABBAABBBAAA',
  'AAAABBBABBABBBAAAA',
  'AABAAABBAABBAAABAA',
  'ABBBBBBABBABBBBBBA'
]
function stars(copies){
  return half.concat(half.slice().reverse()).map(row=>row.repeat(copies))
}
export const cases=[
  {en:'Winter stars',zh:'冬日星纹',input:{rows:stars(2),limit:4,on:[],off:[]}},
  {en:'Four-star cuff',zh:'四星袖口',input:{rows:stars(4),limit:4,on:[],off:[]}},
  {en:'Across the marker',zh:'跨圈浮线',input:{rows:['AABBAAAA','AAAABBAA'],limit:4,on:[],off:[]}},
  {en:'Pinned stripes',zh:'固定条纹',input:{rows:Array(8).fill('AAAAAABBBBBB'.repeat(2)),limit:4,on:[3,33],off:[27,28]}},
  {en:'Blocked join',zh:'跨圈冲突',input:{rows:['AABBAAAA','AAAABBAA'],limit:4,on:[],off:[7,8,9,10,11]}}
]
