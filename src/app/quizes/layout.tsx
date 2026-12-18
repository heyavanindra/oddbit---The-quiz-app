import { TRPCReactProvider } from "@/trpc/client";

export default function QuizesLayout({ children }: LayoutProps<"/quizes">) {
  return <TRPCReactProvider>{children}</TRPCReactProvider>;
}
