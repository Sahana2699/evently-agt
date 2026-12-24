import { AuthFrame } from "@/components/auth/AuthFrame";
import { WelcomeScreen } from "@/components/auth/WelcomeScreen";
import { safeNext } from "@/lib/redirect";

export const metadata = { title: "Welcome to Evently" };

export default async function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  const next = safeNext((await searchParams).next, "/dashboard");

  return (
    <AuthFrame width="wide">
      <WelcomeScreen next={next} />
    </AuthFrame>
  );
}
