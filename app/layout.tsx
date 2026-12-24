import "./globals.css";
export const metadata = { title: "RestaurantOS — The all-in-one restaurant operating system", description: "POS, kitchen, inventory, QR ordering and analytics for restaurants." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
