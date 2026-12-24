import { AuthFrame } from "@/components/auth/AuthFrame";
import { ProfileQuestionnaire } from "@/components/auth/ProfileQuestionnaire";
import { safeNext } from "@/lib/redirect";

export const metadata = { title: "Your profile — Evently" };

/** Step two of three: the profile questionnaire, straight after sign-up. */
export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const next = safeNext((await searchParams).next, "/dashboard");

  return (
    <AuthFrame width="wide">
      <ProfileQuestionnaire next={next} />
    </AuthFrame>
  );
}
