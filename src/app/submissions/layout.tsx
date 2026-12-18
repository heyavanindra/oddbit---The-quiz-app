import { TRPCReactProvider } from "@/trpc/client";

export default function SubmissionsLayout({
  children,
}: LayoutProps<"/submissions">) {
  return <TRPCReactProvider>{children}</TRPCReactProvider>;
}
