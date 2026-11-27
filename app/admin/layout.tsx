import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "RAVS COMMAND — Executive Workspace",
    template: "%s | RAVS COMMAND",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-[#05070D] text-white">{children}</div>;
}
