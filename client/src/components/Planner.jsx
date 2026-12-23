import {useState} from 'react';
import {useApi} from '../hooks/useApi';
import {dashboardApi} from '../api/client';
import {ChefHat} from 'lucide-react';
import ErrorNote from './ErrorNote';

export default function Planner(){
  const {data,error,reload}=useApi(dashboardApi.planner,[]);
  const [slot,setSlot]=useState('Lunch');
  const [shift,setShift]=useState(0);
  if(error)return <ErrorNote message={error} onRetry={reload}/>;
  if(!data)return <p role="status">Loading tomorrow’s plan…</p>;
  const {base,confirmed,history}=data.meals.find(m=>m.type===slot);
  const diners=base===null?null:Math.max(confirmed,Math.round(base*(1+shift/100)));
  const buffer=diners===null?0:Math.ceil(diners*0.05);
  const max=Math.max(1,...history.map(x=>x.actual_students));
  return <section className="mb-6 rounded-3xl bg-[#123c34] text-white p-5 sm:p-7 grid xl:grid-cols-[1.1fr_1fr_1fr] gap-6" aria-label="Tomorrow’s kitchen plan">
    <div>
      <h2 className="flex items-center gap-2 font-semibold text-emerald-200 text-sm"><ChefHat size={18}/>Tomorrow’s kitchen plan</h2>
      <p className="mt-3 text-2xl font-bold">{data.weekday}, {new Date(data.target+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</p>
      <div className="flex flex-wrap gap-1 mt-4">{data.meals.map(({type})=><button key={type} aria-pressed={slot===type} onClick={()=>{setSlot(type);setShift(0)}} className={'px-3 py-2 rounded-full text-xs font-semibold '+(slot===type?'bg-[#d7fa90] text-[#123c34]':'bg-white/10 hover:bg-white/20')}>{type}</button>)}</div>
    </div>
    <div>
      <p className="text-xs text-emerald-100">Attendance on past {data.weekday}s</p>
      <div className="flex items-end gap-2 h-16 my-2">{history.length ? history.map(x=><div key={x.meal_date} className="flex-1 text-center text-[11px]" title={x.meal_date}><span>{x.actual_students}</span><div className="rounded-t bg-emerald-300/80 mt-1" style={{height:40*x.actual_students/max}}/></div>):<span>No matching history yet</span>}</div>
      <p className="text-xs text-emerald-100">{history.length ? 'Median of '+history.length+' prior meals' : 'Using confirmations only'} · {confirmed} confirmed</p>
    </div>
    <div>
      <div aria-live="polite"><strong className="text-4xl text-[#d7fa90]">{diners===null?'—':diners+buffer}</strong> portions
      <p className="text-xs mt-1">{diners===null?'Add attendance to start planning':diners+' diners + '+buffer+' extra (5% buffer)'}</p></div>
      <label className="block text-xs mt-3">What if demand changes? <b>{shift>0?'+':''}{shift}%</b>
      <input type="range" min="-30" max="30" step="5" disabled={!history.length} value={shift} onChange={e=>setShift(Number(e.target.value))} className="block mt-2 w-full accent-[#d7fa90]"/></label>
      <p className="text-[11px] mt-1 text-emerald-100">Preview only · never below confirmed diners</p>
    </div>
  </section>;
}
