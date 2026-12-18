import { TRPCReactProvider } from "@/trpc/client";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <TRPCReactProvider>{children}</TRPCReactProvider>;
}
