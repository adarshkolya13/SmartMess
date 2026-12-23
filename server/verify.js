const assert=require('node:assert/strict');
const express=require('express');
const path=require('node:path');
const {pool}=require('./config/db');
const {baseline}=require('./controllers/planner');
module.exports=async(email,password)=>{
 let token='',count=0;
 async function api(route,body,status=body?201:200,method=body?'POST':'GET'){
 const res=await fetch('http://127.0.0.1:'+process.env.PORT+'/api/'+route,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const json=await res.json();
 if(res.status!==status) console.log('FAILED',route,res.status,json.message);assert.equal(res.status,status,route+' '+res.status+' '+json.message);count++;return json.data;
 }
 assert.equal(baseline([],0),null);
 assert.equal(baseline([{actual_students:2},{actual_students:4}],8),8);
 assert.equal(baseline([20,21,200].map(actual_students=>({actual_students})),0),21);
 await api('meals',undefined,401);
 await api('auth/register',{},404);
 await api('auth/login',{email,password:'wrong'},401);
 token=(await api('auth/login',{email,password},200)).token;
 const plan=await api('dashboard/planner');
 assert.equal(plan.meals.length,3);assert(plan.meals.every(m=>m.history.length===6));
 const day=plan.target;
 const [[totals]]=await pool.query('SELECT (SELECT SUM(quantity_wasted) FROM food_waste) raw_total, (SELECT SUM(total_wasted_kg) FROM daily_wastage_summary) reported');
 assert.equal(totals.raw_total,totals.reported);
 console.log('Waste reconciled',totals,'planner',day);
 for(const route of ['auth/me','meals','students','students/1','food-items','alerts','suppliers','purchases','predictions/accuracy','feedback/item/1','attendance/student/1',...['kpis','wastage-overview','prediction','todays-menu','meal-wise-wastage','top-wasted-items','alerts'].map(x=>'dashboard/'+x),...['daily-summary','weekly-waste?start=2026-01-01&end='+day,'most-wasted','least-wasted','meal-popularity','preparation-efficiency','supplier-expenditure','smart-waste-score','waste-heatmap'].map(x=>'reports/'+x)])await api(route);
 await api('food-items',{item_name:'Millet',category:'Grains',unit:'kg'});
 await api('students',{name:'Sample',email:'sample@example.test',department:'CSBS',year:2});
 await api('suppliers',{supplier_name:'Sample supplier'});
 await api('alerts/read-all',{},200,'PATCH');
 const meal={meal_date:day,meal_type:'Lunch',expected_students:120};
 const {meal_id:id}=await api('meals',meal);const item={meal_id:id,food_item_id:1};
 await api('meals',meal,409);
 await api('meals/'+id+'/menu',{...item,planned_quantity:12,planned_portions:120});
 const entry={meal_id:id,student_id:1};const a=await api('attendance',entry);await api('attendance',entry,409);
 await api('attendance/'+a.attendance_id,{attendance_status:'Attended'},200,'PATCH');
 await api('preparation',{...item,quantity_prepared:12,portions_prepared:120});
 await api('waste',{...item,quantity_wasted:3});
 await api('waste',{...item,quantity_wasted:10},409);
 await api('preparation',{...item,quantity_prepared:2,portions_prepared:20},409);
 await api('waste',{...item,quantity_wasted:-1},400);
 await api('feedback',{...item,student_id:1,rating:4});
 await api('feedback',{...item,student_id:1,rating:6},400);
 await api('purchases',{supplier_id:1,item_name:'Rice',quantity:20,unit:'kg',total_cost:900,purchase_date:day});
 await api('predictions/generate/'+id,{});
 for(const k of ['predictions','preparation','attendance','waste','feedback'])assert((await api(k+'/meal/'+id)).length);
 assert.equal((await api('meals/'+id)).menu.length,1);
 await api('meals/'+id+'/actual-students',{actual_students:0},200,'PATCH');
 await api('meals/'+id+'/status',{status:'invalid'},400,'PATCH');
 const [[alert]]=await pool.query("SELECT alert_id FROM alerts WHERE meal_id=? AND alert_type='high_wastage'",[id]);
 assert(alert);await api('alerts/'+alert.alert_id+'/read',{},200,'PATCH');
 const writes=await Promise.all([1,2].map(()=>fetch('http://127.0.0.1:'+process.env.PORT+'/api/waste',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...item,quantity_wasted:6})})));
 assert.deepEqual(writes.map(x=>x.status).sort(),[201,409]);
 console.log(count,'API checks passed');
 if(process.env.NO_BROWSER)return;
 const web=express(),dist=path.resolve(__dirname,'../client/dist');
 web.use(express.static(dist));web.get('*',(req,res)=>res.sendFile(path.join(dist,'index.html')));
 const listener=web.listen(5188,'127.0.0.1');let browser;
 try{
 browser=await require('playwright').chromium.launch({channel:'chrome'});
 const errors=[];console.log('Chrome launched');
 for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:960}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
 page.setDefaultTimeout(10000);
 const origin='http://127.0.0.1:5188';
 await page.goto(origin);console.log('Login page',width);
 await page.locator('[type=email]').fill(email);await page.locator('[type=password]').fill(password);
 await page.getByRole('button',{name:'Login'}).click();
 await page.getByRole('slider').waitFor().catch(async e=>{console.log(errors,(await page.locator('body').innerText()).slice(0,280));throw e});await page.waitForLoadState('networkidle');
 await page.screenshot({path:'dashboard-'+width+'.png'});
 for(const label of ['View Full Prediction','View meals','View waste tracker']){
 const el=page.getByRole('link',{name:label,exact:true});const dest=await el.getAttribute('href');
 await el.click();await page.waitForURL(origin+dest);await page.goto(origin,{waitUntil:'networkidle'});
 }
 await page.getByRole('button',{name:'Breakfast',exact:true}).first().click();
 await page.getByRole('slider').press('ArrowRight');
 assert((await page.locator('main').innerText()).includes('+5%'));
 await page.getByRole('button',{name:/Notifications,/}).click();await page.waitForURL('**/notifications');
 if(width<600){await page.getByLabel('Open menu').click();await page.getByRole('link',{name:'Meals',exact:true}).click();await page.waitForURL('**/meals');await page.getByLabel('Close menu').waitFor({state:'hidden'})}
 for(const route of ['meals','meals/'+id,'attendance','preparation','wastage','menu-feedback','suppliers','reports','predictions','notifications','settings']){
 await page.goto(origin+'/'+route,{waitUntil:'networkidle'});
 const text=await page.locator('main').innerText();
 if(text.length<15||/unable to connect|failed to fetch|internal server error/i.test(text))errors.push(route);
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))errors.push('overflow '+route+' '+width);
 }
 await page.getByRole('button',{name:/Log Out/i}).click();await page.waitForURL('**/login');
 console.log('Checked routes at',width);
 }
 assert.deepEqual(errors,[]);
 }finally{if(browser)await browser.close();listener.close()}
};
