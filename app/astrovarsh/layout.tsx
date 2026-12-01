import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AstroVarsh — Personal Astrology & Numerology',
  description: 'Explore reflective astrology and numerology tools, including name and mobile-number alignment insights.',
};

export default function AstroVarshLayout({ children }: { children: React.ReactNode }) {
  return children;
}
