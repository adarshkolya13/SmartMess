const {pool}=require('../config/db');
const {ok}=require('../utils/response');

// The median limits the influence of unusually busy days.
function baseline(history, confirmed) {
  const sorted=history.map(row=>Number(row.actual_students)).sort((a,b)=>a-b);
  if (!sorted.length) return confirmed || null;
  const mid=Math.floor(sorted.length/2);
  return Math.max(confirmed, Math.round((sorted[mid]+sorted[sorted.length-1-mid])/2));
}
async function planner(req,res) {
  const [[date]]=await pool.query("SELECT CURDATE()+INTERVAL 1 DAY AS target, DAYNAME(CURDATE()+INTERVAL 1 DAY) AS weekday");
  const [rows]=await pool.query(
    `SELECT meal_type, meal_date, actual_students FROM meals
     WHERE meal_date < ? AND meal_date >= DATE_SUB(?,INTERVAL 8 WEEK)
     AND WEEKDAY(meal_date)=WEEKDAY(?) AND status='Completed' AND actual_students>0
     ORDER BY meal_date`,[date.target,date.target,date.target]);
  const [counts]=await pool.query(
    `SELECT m.meal_type,COUNT(*) AS n FROM meals m JOIN attendance a USING(meal_id)
     WHERE meal_date=? AND attendance_status IN ('Confirmed','Attended') GROUP BY m.meal_type`,[date.target]);
  return ok(res,{...date, meals:['Breakfast','Lunch','Dinner'].map(type=>{
    const history=rows.filter(x=>x.meal_type===type);
    const confirmed=Number(counts.find(x=>x.meal_type===type)?.n||0);
    return {type,history,confirmed,base:baseline(history,confirmed)};
  })});
}
module.exports={baseline,planner};
