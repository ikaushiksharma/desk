import { GeistSans } from "geist/font/sans";
import "./globals.css";
export const metadata = {
  title: "Desk · Career workspace",
  icons: { icon: "/desk.svg" },
};
export default function Layout({ children }) {
  return (
    <html
      className={`dark antialiased ${GeistSans.variable}`}
      lang="en"
      dir="ltr"
    >
      <body>{children}</body>
    </html>
  );
}
