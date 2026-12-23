import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PracticeSession } from "@/components/practice/practice-session";
import { getOwnedSession, getSessionPlan, getStepProgress } from "@/data/practice";
import { courseTarget } from "@/domain/languages";
import { getT } from "@/i18n/server";
import { TargetLanguage } from "@/i18n/target-context";
import { getCurrentUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.practice} · Morph` };
}

export default function PracticePage({ params }: PageProps<"/[lang]/practice/[sessionId]">) {
  return (
    <Suspense fallback={<PracticeSkeleton />}>
      <Practice params={params} />
    </Suspense>
  );
}

async function Practice({ params }: { params: PageProps<"/[lang]/practice/[sessionId]">["params"] }) {
  const { sessionId } = await params;
  const user = await getCurrentUser();
  const session = await getOwnedSession(user.id, sessionId);
  if (!session) redirect("/journey"); // most likely a checkpoint that was left
  // A finished session's link opens its review.
  if (session.endedAt) redirect(`/sessions/${session.id}`);

  const [items, progress, t] = await Promise.all([
    getSessionPlan(user.id, session),
    session.kind === "learn" && session.stepId ? getStepProgress(user.id, session.stepId) : null,
    getT(),
  ]);

  const target = courseTarget(session.courseId);
  return (
    <TargetLanguage language={target}>
      <PracticeSession
        sessionId={session.id}
        kind={session.kind}
        stepId={session.stepId}
        stepTitle={session.stepTitle ?? t.session.practice}
        levelId={session.levelId}
        items={items}
        progress={progress}
        target={target}
      />
    </TargetLanguage>
  );
}

async function PracticeSkeleton() {
  const t = await getT();
  return (
    <main
      aria-busy="true"
      aria-label={t.practice.preparing}
      className="mx-auto flex min-h-app w-full max-w-[840px] flex-col gap-6 px-4 pt-16 sm:justify-center sm:gap-8 sm:px-8 sm:pt-0"
    >
      <div className="h-7 w-40 animate-pulse rounded-full bg-white/75" />
      <div className="h-14 w-[min(520px,90%)] animate-pulse rounded-xl bg-white/75" />
      <div className="h-[92px] animate-pulse rounded-[22px] bg-white/65" />
    </main>
  );
}
