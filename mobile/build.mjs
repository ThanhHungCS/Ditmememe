import fs from 'node:fs';
process.chdir(new URL('.',import.meta.url).pathname.replace(/^\/(\w:)/,'$1'));
const read=p=>fs.readFileSync(p,'utf8');
const embed=(path,type)=>'data:image/'+type+';base64,'+fs.readFileSync(path).toString('base64');
const memes={};
for(const name of fs.readdirSync('../../Meme')){
 if(/\.(jpe?g|webp)$/i.test(name))memes[name]=embed('../../Meme/'+name,/\.webp$/i.test(name)?'webp':'jpeg');
}
const images={memes,shop:embed('affiliate.png','png'),keyboard:embed('keyboard.png','png')};
fs.writeFileSync('../index.html',read('template.html').replace('/*DATA*/',()=>read('data.js')+'\nconst images='+JSON.stringify(images)+';').replace('/*APP*/',()=>read('app.js')));
