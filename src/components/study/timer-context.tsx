import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { timerDurations, timerRemaining, type TimerMode } from '@/lib/study-model';
import { useWorkspace } from '@/lib/study-data';
interface TimerContextValue { mode:TimerMode; remaining:number;running:boolean;busy:boolean;subjectId:string;changeMode:(mode:TimerMode)=>Promise<void>;toggle:()=>Promise<void>;reset:()=>Promise<void>;setSubject:(id:string)=>Promise<void>; }
const TimerContext=createContext<TimerContextValue|null>(null);
export function TimerProvider({children}:{children:ReactNode}){const {user,profile}=useWorkspace();const qc=useQueryClient();const [clock,setClock]=useState(Date.now());const [busy,setBusy]=useState(false);const finishing=useRef(false);
 const {data:timer}=useQuery({queryKey:['timer',user.id],queryFn:async()=>{const {data,error}=await supabase.from('timer_state').select('*').eq('user_id',user.id).maybeSingle();if(error)throw error;return data;},refetchInterval:15000});
 const mode:TimerMode=timer?.mode==='short'?'short':timer?.mode==='long'?'long':'focus';const remaining=timerRemaining(timer?.ends_at??null,timer?.remaining??timerDurations[mode],clock);const running=!!timer?.ends_at;
 useEffect(()=>{const id=setInterval(()=>setClock(Date.now()),500);return()=>clearInterval(id);},[]);
 useEffect(()=>{if(!running||remaining>0||finishing.current)return;finishing.current=true;void(async()=>{try{const {data,error}=await supabase.rpc('complete_focus_session');if(error)throw error;if(data){toast.success(mode==='focus'?'Focus session complete. Nice work!':'Break complete. Ready for a fresh start?');if(profile.notifications&&'Notification' in window&&Notification.permission==='granted')new Notification('STUDYFLOW',{body:mode==='focus'?'Your study session is complete!':'Your break is complete!'});}await Promise.all([qc.invalidateQueries({queryKey:['timer']}),qc.invalidateQueries({queryKey:['workspace']})]);}catch(e){toast.error(e instanceof Error?e.message:'Could not save the session.');}finally{finishing.current=false;}})();},[running,remaining,mode,qc,profile.notifications]);
 async function write(update:{mode?:TimerMode;remaining?:number;ends_at?:string|null;subject_id?:string|null}){setBusy(true);try{const {error}=await supabase.from('timer_state').upsert({user_id:user.id,mode,remaining,ends_at:timer?.ends_at??null,subject_id:timer?.subject_id??null,...update});if(error)throw error;await qc.invalidateQueries({queryKey:['timer']});}catch(e){toast.error(e instanceof Error?e.message:'Could not update timer.');}finally{setBusy(false);}}
 const value:TimerContextValue={mode,remaining,running,busy,subjectId:timer?.subject_id??'',changeMode:async next=>{await write({mode:next,remaining:timerDurations[next],ends_at:null});},toggle:async()=>{await write({remaining,ends_at:running?null:new Date(Date.now()+remaining*1000).toISOString()});},reset:async()=>{await write({remaining:timerDurations[mode],ends_at:null});},setSubject:async id=>{await write({subject_id:id||null});}};
 return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}
export function useTimer(){const timer=useContext(TimerContext);if(!timer)throw new Error('Timer is unavailable');return timer;}
