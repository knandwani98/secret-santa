import Image from "next/image";

type IllustrationProps = { className?: string };

function IllustrationFrame({ src, className = "" }: IllustrationProps & { src: string }) {
  return (
    <div className={`overflow-hidden rounded-[18px] bg-[#f5f8fc] ${className}`}>
      <Image src={src} alt="" width={960} height={720} className="h-auto w-full mix-blend-multiply" />
    </div>
  );
}

export function HeroNames({ className = "" }: IllustrationProps) {
  return (
    <Image
      src="/landing/hero-names.webp"
      alt=""
      width={768}
      height={768}
      preload
      fetchPriority="high"
      className={`pointer-events-none mix-blend-multiply ${className}`}
    />
  );
}

export function HeroSpin({ className = "" }: IllustrationProps) {
  return (
    <Image
      src="/landing/hero-spin.webp"
      alt=""
      width={768}
      height={768}
      preload
      fetchPriority="high"
      className={`pointer-events-none mix-blend-multiply ${className}`}
    />
  );
}

export function CompareOpen({ className }: IllustrationProps) {
  return <IllustrationFrame src="/landing/compare-open.webp" className={className} />;
}

export function CompareSecret({ className }: IllustrationProps) {
  return <IllustrationFrame src="/landing/compare-secret.webp" className={className} />;
}

export function StepRoom({ className }: IllustrationProps) {
  return <IllustrationFrame src="/landing/step-room.webp" className={className} />;
}

export function StepInvite({ className }: IllustrationProps) {
  return <IllustrationFrame src="/landing/step-invite.webp" className={className} />;
}

export function StepDraw({ className }: IllustrationProps) {
  return <IllustrationFrame src="/landing/step-draw.webp" className={className} />;
}

export function StepSpin({ className }: IllustrationProps) {
  return <IllustrationFrame src="/landing/step-spin.webp" className={className} />;
}
