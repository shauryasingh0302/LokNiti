import { AppShell } from "../../components/workspace/app-shell";

export default function ChallengesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
