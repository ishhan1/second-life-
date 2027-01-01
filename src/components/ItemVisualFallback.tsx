import type { CategoryId, Lane } from '../../shared/types.ts';

interface ItemVisualFallbackProps {
  visualKey?: string;
  category: CategoryId;
  lane: Lane;
  title: string;
}

/**
 * Plain gray box displaying the item name whenever a real photo file is missing
 * from /demo-images/. Never renders drawings, icons, or placeholder art.
 */
export function ItemVisualFallback({ title }: ItemVisualFallbackProps) {
  return (
    <div
      role="img"
      aria-label={title}
      className="flex h-full w-full items-center justify-center bg-[#e9ecea] p-4 text-center"
    >
      <span className="line-clamp-3 text-sm font-semibold leading-snug text-[#4b5850]">
        {title}
      </span>
    </div>
  );
}
