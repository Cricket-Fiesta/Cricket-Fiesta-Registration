import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

export default function Navbar() {
  return (
    <nav className="bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 border-b border-blue-800 px-4 sm:px-6 py-3 sticky top-0 z-50 shadow-md">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <div className="relative w-11 h-10 sm:w-14 sm:h-12 flex-shrink-0">
            <Image
              src="/logo.png"
              alt="CSSA Cricket Fiesta Logo"
              fill
              sizes="56px"
              unoptimized
              className="object-contain drop-shadow-sm"
              priority
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-white tracking-wide leading-tight flex items-baseline">
                <span>Cricket Fiesta</span>
                <span className="inline-block animate-year-loop text-blue-100 ml-0.5">&apos;27</span>
              </h1>
              <span className="text-blue-700 text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-white shadow-sm">
                Registration
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-blue-100">Team &amp; Player Registration Portal</p>
          </div>
        </Link>
      </div>
    </nav>
  );
}
