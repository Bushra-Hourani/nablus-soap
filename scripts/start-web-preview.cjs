// Keep the source watcher running in the explicitly selected project directory.
const fs=require('node:fs'),path=require('node:path');
const projectRoot=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const port=Number(process.argv[3]||8081);
const cli=path.join(projectRoot,'node_modules','expo','bin','cli');
if(!fs.existsSync(cli)||!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid Expo project or web port.');
process.chdir(projectRoot);
delete process.env.CI;
process.env.BROWSER='none';
console.log('Starting current Expo source:',projectRoot,'on port',port);
process.argv=[process.execPath,cli,'start','--web','--localhost','--port',String(port),'--max-workers','1'];
require(cli);
