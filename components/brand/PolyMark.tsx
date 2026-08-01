import Image from 'next/image';

type PolyMarkProps = {
  size?: number;
  className?: string;
  alt?: string;
};

/** Shared block-avatar mark for the app chrome and account surfaces. */
export function PolyMark({ size = 40, className, alt = '' }: PolyMarkProps) {
  return (
    <Image
      src="/polyme-mark.svg"
      alt={alt}
      width={size}
      height={size}
      className={className}
      aria-hidden={alt ? undefined : true}
    />
  );
}
