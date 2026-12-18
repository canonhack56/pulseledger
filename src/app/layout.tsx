import "./globals.css";
export const metadata = { title: "PulseLedger", description: "Revenue operations for South African SMEs" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en-ZA"><body>{children}</body></html>;
}
