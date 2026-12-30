// Offline smoke test of the renderer and event handlers with a minimal DOM stub.
// Layout, browser APIs and hosting are outside the scope of this test.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
class Element {
  children = []
  style = { setProperty(){} }
  setAttribute(k,v){this[k]=v}
  append(...children){this.children.push(...children)}
  replaceChildren(){this.children=[]}
  set innerHTML(html){this.children=Array.from(html.matchAll(/<button>/g),()=>new Element())}
  scrollIntoView(){}
}
const nodes = new Map()
const get = s => {
  if(!nodes.has(s))nodes.set(s,new Element())
  return nodes.get(s)
}
const location=new URL('https://example.org/')
const context=vm.createContext({
  document:{querySelector:get,querySelectorAll:()=>get('#params').children,
            createElement:()=>new Element()},
  window:{},location,history:{replaceState(a,b,hash){location.hash=hash}}
})
for(const file of ['cases','app'])
  vm.runInContext(fs.readFileSync(__dirname+'/web/'+file+'.js','utf8'),context)
const labs=['trailwatch','agentgate','scopecheck','bompath','logveil']
const expected=vm.runInContext('JSON.stringify(cases)',context)
for(const [i,name] of labs.entries()){
  get('nav').children[i].onclick()
  context.window.onhashchange()
  assert.equal(get('h1').textContent.toLowerCase(),name)
  for(let j=0;j<8;j++){
    for(let k=0;k<3;k++)get('#params').children[2*k+((j>>(2-k))&1)].onclick()
    assert.equal(location.hash,'#'+name+'-'+j)
    context.window.onhashchange()
    assert.deepEqual(['#input','#output'].map(s=>JSON.parse(get(s).textContent)),JSON.parse(expected)[name][j])
    assert.ok(get('#results').children.length>1)
    assert.ok(get('#results').children[0].children.every(c=>c.textContent && !c.textContent.includes('undefined')))
    get('#run').onclick()
    assert.ok(get('details').open)
    get('#reset').onclick()
    assert.equal(location.hash,'#'+name+'-0')
  }
}
console.log('40 scenarios passed')

