/** Read-only DS/native/CSS inventory. Counts source occurrences, not compliance. */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('../../portals/app/node_modules/typescript');
const repo=path.resolve(__dirname,'../..');
process.chdir(repo);
const root=path.resolve('portals/app/app');
const all=[];
function scan(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,ent.name);if(ent.isDirectory())scan(f);else if(/\.(tsx|css)$/.test(f))all.push(f);}}
scan(root);
const files=[];const sizes=[];const native=[];const obsolete=[];const dsTotals={};const css=[];
for(const file of all){const source=fs.readFileSync(file,'utf8');const rel=path.relative(root,file).replaceAll('\\','/');
 if(file.endsWith('.css')){css.push({file:rel,lines:source.split('\n').length,hex:(source.match(/#[a-fA-F0-9]{3,8}\b/g)||[]).length,fixedType:[...source.matchAll(/(?:font-size|line-height)\s*:\s*([^;}]+)/g)].filter(m=>/\d(?:px|rem|em)/.test(m[1])).length,important:(source.match(/!important/g)||[]).length});continue;}
 const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const imports=new Map();
 for(const node of ast.statements)if(ts.isImportDeclaration(node)){const spec=node.moduleSpecifier.text;const ds=spec.startsWith('@vxture/design-system')||/(^|\/)ds$/.test(spec);const bindings=node.importClause?.namedBindings;if(bindings&&ts.isNamedImports(bindings))for(const el of bindings.elements)imports.set(el.name.text,{source:spec,ds,name:el.propertyName?.text||el.name.text});}
 const item={file:rel,ds:{},local:{},native:{},sizes:[],exports:[]};
 function visit(node){if(ts.isFunctionDeclaration(node)&&node.name&&node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword))item.exports.push(node.name.text);
 if(ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node)){const tag=node.tagName.getText(ast);const line=ast.getLineAndCharacterOfPosition(node.getStart()).line+1;const imp=imports.get(tag);const size=node.attributes.properties.find(p=>ts.isJsxAttribute(p)&&p.name.text==='size');const val=size?.initializer?.getText(ast)||'(default)';
 if(imp?.ds){item.ds[tag]=(item.ds[tag]||0)+1;dsTotals[tag]=(dsTotals[tag]||0)+1;if(size||['Button','Input','NativeSelect','Textarea','SelectTrigger','SegmentedControl','StatusBadge','ShellHeader'].includes(tag)){const entry={file:rel,line,tag,size:val};sizes.push(entry);item.sizes.push(entry);}}
 else if(/^[A-Z]/.test(tag))item.local[tag]=(item.local[tag]||0)+1;
 if(['button','input','select','textarea','table'].includes(tag)){item.native[tag]=(item.native[tag]||0)+1;native.push({file:rel,line,tag,markup:node.getText(ast).slice(0,230)});}
 }
 ts.forEachChild(node,visit);}
 visit(ast);
 for(const match of source.matchAll(/\btext-(?:body-(?:md|sm|lg)|title-(?:xl|lg|md|sm)|label-(?:md|sm))\b/g))obsolete.push({file:rel,line:source.slice(0,match.index).split('\n').length,class:match[0]});
 files.push(item);
}
fs.mkdirSync('output',{recursive:true});
const report={limitations:['DS boundary imports include local ViewHeader/AppTheme adapters; not all are raw DS components.','Names/counts do not prove absence of className overrides or inherited CSS.','Hex/fixed typography metrics are search candidates, not confirmed defects.'],generatedAt:new Date().toISOString(),scope:'app TSX/CSS only; JSX occurrences, not live rendered instance counts',summary:{tsx:files.length,css:css.length,cssLines:css.reduce((a,x)=>a+x.lines,0),dsNames:Object.keys(dsTotals).length,dsOccurrences:Object.values(dsTotals).reduce((a,b)=>a+b,0),nativeOccurrences:native.length,obsoleteTypography:obsolete.length},dsTotals,files,sizes,native,obsolete,css};
fs.writeFileSync('output/ds-usage-inventory.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report.summary));
// Detailed provenance is in output/ds-usage-inventory.json.



