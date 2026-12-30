import "@fontsource-variable/inter";
import "../style.css";
export const metadata = {
  title: "Desk · Career workspace",
  icons: { icon: "/desk.svg" },
};
export default function Layout({ children }) {
  return (
    <html className="dark" lang="en">
      <body>{children}</body>
    </html>
  );
}
