import Link from 'next/link';

export function BrandIcon({ className = 'h-8 w-8' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[10px] bg-brand text-white shadow-xs ${className}`}
      aria-hidden="true"
    >
      <svg className="h-[60%] w-[60%]" viewBox="0 0 24 24" fill="none">
        <path
          d="M4.5 9.5L6.2 4.8C6.4 4.3 6.9 4 7.4 4H16.6C17.1 4 17.6 4.3 17.8 4.8L19.5 9.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4 9.5H20V11C20 12.4 18.9 13.5 17.5 13.5C16.1 13.5 15 12.4 15 11C15 12.4 13.9 13.5 12.5 13.5C11.1 13.5 10 12.4 10 11C10 12.4 8.9 13.5 7.5 13.5C6.1 13.5 5 12.4 5 11L4 9.5Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M6 13.5V19C6 19.6 6.4 20 7 20H17C17.6 20 18 19.6 18 19V13.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.75 16.75L11.25 18.25L14.5 15"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function BrandMark({ href = '/', size = 'md', showWordmark = true, className = '' }) {
  const iconCls =
    size === 'sm'
      ? 'h-7 w-7'
      : size === 'lg'
        ? 'h-9 w-9'
        : size === 'responsive'
          ? 'h-7 w-7 sm:h-8 sm:w-8'
          : 'h-8 w-8';
  const textCls =
    size === 'sm'
      ? 'text-[14px]'
      : size === 'lg'
        ? 'text-xl'
        : size === 'responsive'
          ? 'text-[14px] sm:text-[17px]'
          : 'text-base sm:text-[17px]';

  const content = (
    <span className={`inline-flex shrink-0 items-center gap-1.5 sm:gap-2 ${!href ? className : ''}`}>
      <BrandIcon className={iconCls} />
      {showWordmark && (
        <span className={`font-display whitespace-nowrap font-bold tracking-tight text-ink ${textCls}`}>
          Catálogo<span className="text-brand">WhatsApp</span>
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 shrink-0 items-center rounded-[10px] transition-opacity hover:opacity-90 ${className}`}
    >
      {content}
    </Link>
  );
}
