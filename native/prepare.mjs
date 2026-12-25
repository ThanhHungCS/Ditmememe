import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const html=fs.readFileSync('../index.html','utf8');
if(!html.includes('window.deviceServices'))throw Error('Rebuild web first');
fs.mkdirSync('www',{recursive:true});
const trial=process.argv.includes('--trial-ads');
const extra=trial?'<link rel="stylesheet" href="trial.css"><script src="trial.js"></script>':'<script src="startio.js"></script>';
fs.writeFileSync('www/index.html',html.replace('<meta charset','<head><meta charset').replace('</style>', '</style><script src="services.js"></script>'+extra+'</head><body>'));
if(!trial)fs.copyFileSync('startio.js','www/startio.js');
if(trial)for(const name of ['trial.js','trial.css'])fs.copyFileSync(name,'www/'+name);
fs.copyFileSync('services.js','www/services.js');


