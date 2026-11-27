import "./globals.css";

export const metadata = {
  title: "Jukti — Debate Sparring Partner",
  description:
    "Practice live debates against an AI opponent, in Bangla and English, with rubric scoring and drills."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-body antialiased">{children}</body>
    </html>
  );
}
