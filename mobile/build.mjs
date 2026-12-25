import fs from 'node:fs';
process.chdir(new URL('.',import.meta.url).pathname.replace(/^\/(\w:)/,'$1'));
const read=p=>fs.readFileSync(p,'utf8');
const embed=(path,type)=>'data:image/'+type+';base64,'+fs.readFileSync(path).toString('base64');
const memes={};
for(const name of fs.readdirSync('../../Meme')){
 if(/\.(jpe?g|webp)$/i.test(name))memes[name]=embed('../../Meme/'+name,/\.webp$/i.test(name)?'webp':'jpeg');
}
const images={memes,shop:embed('affiliate.png','png'),keyboard:embed('keyboard.png','png')};
const config=fs.existsSync('../admin/config.js')?read('../admin/config.js'):read('../admin/config.example.js');
const parser=read('app.js').split('function parseTemplates')[1].split('async function loadTemplates')[0];
fs.writeFileSync('../admin/base.js',read('data.js')+'\nconst images='+JSON.stringify(images)+';\nfunction parseTemplates'+parser);
fs.writeFileSync('../index.html',read('template.html').replace('/*DATA*/',()=>read('data.js')+'\nconst images='+JSON.stringify(images)+';').replace('/*APP*/',()=>config+'\n'+read('app.js')));
