export const BrandLogo = ({ className = '' }: { className?: string }) => (
  <>
    <img src="/brand/logo.svg" alt="Avma Play" draggable={false} className={`${className} block select-none pointer-events-none dark:hidden`} />
    <img src="/brand/logo-dark.svg" alt="" aria-hidden="true" draggable={false} className={`${className} hidden select-none pointer-events-none dark:block`} />
  </>
);
