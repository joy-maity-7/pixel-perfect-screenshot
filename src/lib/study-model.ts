import type { Tables } from '@/integrations/supabase/types';
import { differenceInCalendarDays, format, isSameDay, startOfWeek, addDays } from 'date-fns';
export type Task = Tables<'tasks'>;
export type Subject = Tables<'subjects'>;
export type Session = Tables<'study_sessions'>;
export type Profile = Tables<'profiles'>;
export const timerDurations = { focus: 1500, short: 300, long: 900 } as const;
export type TimerMode = keyof typeof timerDurations;
export function timerRemaining(endsAt: string | null, remaining: number, now = Date.now()) { return endsAt ? Math.max(0, Math.ceil((new Date(endsAt).getTime()-now)/1000)) : remaining; }
export function completion(tasks: Task[]) { return tasks.length ? Math.round(tasks.filter(t=>t.completed).length/tasks.length*100) : 0; }
export function overdue(task: Task, now = Date.now()) { return !task.completed && new Date(task.due_at).getTime()<now; }
export function studyMinutes(sessions: Session[], date: Date) { return sessions.filter(s=>isSameDay(new Date(s.completed_at),date)).reduce((sum,s)=>sum+s.duration/60,0); }
export function weekData(sessions: Session[], date = new Date()) { const start=startOfWeek(date,{weekStartsOn:1}); return Array.from({length:7},(_,i)=>{const day=addDays(start,i);return {day:format(day,'EEE'),date:day,minutes:studyMinutes(sessions,day),hours:Number((studyMinutes(sessions,day)/60).toFixed(2))};}); }
export function streak(sessions: Session[], date=new Date()) { const days = new Set(sessions.map(s=>format(new Date(s.completed_at),'yyyy-MM-dd'))); let cursor=date; if(!days.has(format(cursor,'yyyy-MM-dd'))) cursor=addDays(cursor,-1); let count=0; while(days.has(format(cursor,'yyyy-MM-dd'))){count++;cursor=addDays(cursor,-1);} return count; }
export function deadlineLabel(task: Task) { const diff=differenceInCalendarDays(new Date(task.due_at),new Date());return diff===0?'Today':diff===1?'Tomorrow':format(new Date(task.due_at),'MMM d'); }
export function pageHead(title:string, description:string) { return { meta:[{title:`${title} · STUDYFLOW`},{name:'description',content:description},{property:'og:title',content:`${title} · STUDYFLOW`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}] }; }
