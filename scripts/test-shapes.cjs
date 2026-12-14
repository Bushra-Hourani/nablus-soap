const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict');
const box={exports:{}};new Function('exports',ts.transpile(fs.readFileSync('src/soapGeometry.ts','utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}))(box.exports);
const {soapOutline}=box.exports;
for(const size of [61,165,210,420]){
 const rounded=soapOutline('rounded',size),square=soapOutline('square',size),round=soapOutline('round',size);
 assert(rounded.width>rounded.height,'Rounded bar must remain rectangular');
 assert.equal(square.width,square.height,'Square must have equal sides');assert.equal(square.radius,5);
 assert.equal(round.width,round.height,'Round must be circular, not oval');assert.equal(round.radius,round.width/2);
 assert(square.height>rounded.height,'Shape changes must affect geometry, not only corner radius');
}
console.log('Shape geometry checks passed for mold, cut bars, saved preview and SVG sizes.');
