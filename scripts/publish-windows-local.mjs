import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const id=process.argv[2];
const catalog=JSON.parse(await readFile('scripts/arcade-games.json','utf8'));
if(!Object.hasOwn(catalog,id))throw new Error('Unknown game.');
const file=catalog[id].replace(/[^A-Za-z0-9]+/g,'-')+'.exe';
const source='.snake-native/'+id+'/'+file;
const bytes=await readFile(source);
if (bytes.readUInt16LE(0)!==0x5a4d)throw new Error('Not a Windows executable.');
const destination='public/game-builds/'+id+'/1.0.0/';
await mkdir(destination,{recursive:true});
await copyFile(source,destination+file);
const manifest={gameId:id,version:'1.0.0',platform:'windows',architecture:'x64',format:'exe',bytes:bytes.length,
  releaseDate:new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),
  url:'/'+destination.slice(7)+file,sha256:createHash('sha256').update(bytes).digest('hex'),
  requirements:'Windows x64 and Microsoft Edge WebView2 Runtime.',releaseNotes:'Standalone Windows release tested in WebView2. Unsigned.',availability:'available'};
await writeFile(destination+'windows-x64.json',JSON.stringify(manifest,null,2)+'\n');
console.log(file+' '+manifest.sha256);
