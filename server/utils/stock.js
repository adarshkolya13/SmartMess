const {pool}=require('../config/db');
const {fail,ok}=require('./response');

// Lock the parent meal first so that simultaneous entries can't overspend a batch.
module.exports=async function record(req,res,waste){
  const {meal_id,food_item_id,quantity_prepared,portions_prepared,quantity_wasted,reason='Other'}=req.body;
  const amount=waste?quantity_wasted:quantity_prepared;
  if(![meal_id,food_item_id].every(n=>Number.isSafeInteger(Number(n))&&Number(n)>0) ||
      !/^\d{1,6}(\.\d{1,2})?$/.test(String(amount)) || (waste && Number(amount)<=0) ||
      (!waste && !/^\d{1,8}$/.test(String(portions_prepared)))) return fail(res,'Check meal, food, weight and portions.');
  const db=await pool.getConnection();
  try{
    await db.beginTransaction();
    const [[meal]]=await db.execute('SELECT meal_id FROM meals WHERE meal_id=? FOR UPDATE',[meal_id]);
    if(!meal){await db.rollback();return fail(res,'Meal not found.',404)}
    const ids=[meal_id,food_item_id];
    const [[batch]]=await db.execute('SELECT quantity_prepared FROM food_preparation WHERE meal_id=? AND food_item_id=?',ids);
    const [[used]]=await db.execute('SELECT COALESCE(SUM(quantity_wasted),0) AS total FROM food_waste WHERE meal_id=? AND food_item_id=?',ids);
    const grams=n=>Math.round(Number(n)*1000);
    if(grams(used.total)+(waste?grams(amount):0)>grams(waste?batch?.quantity_prepared||0:amount)){
      await db.rollback();
      return fail(res,'Waste cannot exceed the recorded preparation for this dish. Check the quantities.',409);
    }
    const [result]=waste?
      await db.execute('INSERT INTO food_waste(meal_id,food_item_id,quantity_wasted,reason) VALUES(?,?,?,?)',[...ids,amount,reason]):
      await db.execute('INSERT INTO food_preparation(meal_id,food_item_id,quantity_prepared,portions_prepared) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE quantity_prepared=?,portions_prepared=?',[...ids,amount,portions_prepared,amount,portions_prepared]);
    await db.commit();
    return ok(res,waste?{waste_id:result.insertId}:{meal_id,food_item_id,quantity_prepared,portions_prepared},201);
  }catch(e){await db.rollback();throw e}finally{db.release()}
};
