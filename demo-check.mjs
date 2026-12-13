import {JSDOM} from 'jsdom'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {window:w}=new JSDOM(readFileSync('public/demo.html','utf8'),{url:'https://demo.example/demo.html',runScripts:'dangerously',beforeParse(win){
 win.HTMLDialogElement.prototype.showModal=function(){this.open=true}
 win.HTMLDialogElement.prototype.close=function(){this.open=false}
}})
try {
const $=q=>w.document.querySelector(q)
const click=text=>{const b=[...w.document.querySelectorAll('button')].find(el=>el.textContent.trim()===text);assert.ok(b,text);b.click()}
const row=()=> $('[data-name="Rao"]')
const value=()=>row().cells[4].textContent
assert.equal(w.document.querySelectorAll('[data-name]').length,8)
const before=value()
click('Household')
const s=$('select');s.value='1';s.dispatchEvent(new w.Event('change'))
click('Pause deliveries')
click('Confirm pause')
click('Delivery')
assert.match(row().textContent,/Paused/)
click('Household')
click('Resume today')
click('Delivery')
row().querySelector('button').click()
click('Owner')
assert.equal(Number(value().replace(/\D/g,'')),Number(before.replace(/\D/g,''))+28)
click('Delivery')
row().querySelector('button').click()
click('Owner')
assert.equal(value(),before)
console.log('Demo passed: 8 homes, pause, skip, resume, charge, undo.')
} finally {w.close()}
