import type { Metadata } from "next";
import "./manual.css";

export const metadata: Metadata = {
  title: { default: "Documentação | Grupo Casco", template: "%s · Documentação | Grupo Casco" },
  description: "Manual da plataforma de gestão de escopos do Grupo Casco.",
  robots: { index: false, follow: false },
};

export default function ManualLayout({ children }: { children: React.ReactNode }) {
  return children;
}
