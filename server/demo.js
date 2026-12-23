// Start a private, disposable demo. Never reset an existing database.
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const mysql = require('mysql2/promise');
require('dotenv').config({path:process.env.SMARTMESS_ENV || path.join(__dirname,'.env')});
async function demo(){
 const env=process.env;
 const host=env.DB_HOST||'localhost';
 if(!['localhost','127.0.0.1','::1'].includes(host))throw Error('Local MySQL only');
 const schema='smartmess_demo_'+crypto.randomBytes(5).toString('hex');
 const db=await mysql.createConnection({host,port:env.DB_PORT||3306,user:env.DB_USER||'root',password:env.DB_PASSWORD||'',multipleStatements:true});
 await db.query('CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',[schema]);
 try{
 await db.changeUser({database:schema});
 for(const file of ['schema','views','triggers','procedures','seed']){
 const sql=fs.readFileSync(path.join(__dirname,'../database',file+'.sql'),'utf8').replace(/^(DROP DATABASE|CREATE DATABASE|USE )[^;\n]*;/gmi,'');
 if(/smartmess_db\./i.test(sql))throw Error('Unexpected external reference');
 const parts=sql.split(/^DELIMITER .+$/gm);
 for(let i=0;i<parts.length;i++){
 for(const part of (i%2?parts[i].split('$$'):[parts[i]])){
 if(part.replace(/--.*/g,'').trim())await db.query(part);
 }}
 console.log('Loaded',file);
 }
 const pw=crypto.randomBytes(12).toString('hex');
 await db.execute('UPDATE admins SET password_hash=?',[await require('bcryptjs').hash(pw,10)]);
 const [[admin]]=await db.query('SELECT email FROM admins ORDER BY admin_id LIMIT 1');
 Object.assign(env,{DB_NAME:schema,JWT_SECRET:crypto.randomBytes(48).toString('hex'),PORT:env.DEMO_PORT||'5318',CORS_ORIGIN:'http://127.0.0.1:5188'});
 const app=require('./server');
 const http=app.listen(+env.PORT,'127.0.0.1');
 if(env.DEMO_TEST==='1'){
 try{await require('./verify')(admin.email,pw)}finally{http.close();await require('./config/db').pool.end()}
 }else{
 const express=require('express'), web=express(),dist=path.join(__dirname,'../client/dist');
 web.use(express.static(dist));
 web.get('*',(req,res)=>res.sendFile(path.join(dist,'index.html')));
 const preview=web.listen(5188,'127.0.0.1',()=>console.log('http://127.0.0.1:5188\nLocal demo login:',admin.email,pw));
 process.once('SIGINT',()=>preview.close());
 await new Promise(resolve=>process.once('SIGINT',resolve));
 http.close();await require('./config/db').pool.end();
 }
 }finally{await db.query('DROP DATABASE ??',[schema]);await db.end()}
}
demo().catch(e=>{console.error(e.code==='ER_ACCESS_DENIED_ERROR'?e.code:e.message,e.sqlMessage||'',e.stack.split('\n').slice(1,3));process.exit(1)});
