import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from '@/components/study/auth';
import { pageHead } from '@/lib/study-model';
export const Route = createFileRoute("/")({
  head:()=>pageHead('Welcome','Sign in to STUDYFLOW, your personal study planner for tasks, focus sessions, and progress.'),
  component: AuthPage,
});
