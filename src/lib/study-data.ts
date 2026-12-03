import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { toast } from 'sonner';
export async function allRows<T>(fetchPage:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:{message:string}|null}>) { const rows:T[]=[];for(let from=0;;from+=1000){ const result=await fetchPage(from,from+999);if(result.error) throw new Error(result.error.message);rows.push(...(result.data??[]));if((result.data?.length??0)<1000) return rows;} }
export const workspaceOptions = queryOptions({queryKey:['workspace'],queryFn:async()=>{
 const {data:{user},error}=await supabase.auth.getUser();if(error||!user) throw new Error('Please sign in again.');
 const [profile,tasks,subjects,sessions]=await Promise.all([
 supabase.from('profiles').select('*').eq('id',user.id).single(),
 allRows<Tables<'tasks'>>((a,b)=>supabase.from('tasks').select('*').eq('user_id',user.id).order('due_at').range(a,b)),
 allRows<Tables<'subjects'>>((a,b)=>supabase.from('subjects').select('*').eq('user_id',user.id).order('created_at').range(a,b)),
 allRows<Tables<'study_sessions'>>((a,b)=>supabase.from('study_sessions').select('*').eq('user_id',user.id).order('completed_at',{ascending:false}).range(a,b))]);
 if(profile.error) throw new Error(profile.error.message);return {user,profile:profile.data,tasks,subjects,sessions};
},staleTime:30000});
export function useWorkspace(){return useSuspenseQuery(workspaceOptions).data;}
export function useSave(){const qc=useQueryClient();return async(work:()=>PromiseLike<{error:{message:string}|null}>,message:string)=>{try{const result=await work();if(result.error)throw new Error(result.error.message);await qc.invalidateQueries({queryKey:['workspace']});if(message)toast.success(message);return true;}catch(e){toast.error(e instanceof Error?e.message:'Could not save. Please try again.');return false;}};}
