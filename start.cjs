// Build a fresh local client and run either the demo or the integration suite.
const path=require('node:path');
const {spawnSync}=require('node:child_process');
process.chdir(__dirname);
process.env.VITE_API_URL='http://127.0.0.1:5318/api';
process.env.DEMO_PORT='5318';
process.env.DEMO_TEST=process.argv.includes('--test')?'1':'0';
const build=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build'],{
 cwd:path.join(__dirname,'client'),stdio:'inherit'
});
if(build.status!==0) process.exit(1);
require('./server/demo');
