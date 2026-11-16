import Image from "next/image";
import leafDrops from "../../public/bg/leaf-drops.jpg";
import leavesDark from "../../public/bg/leaves-dark.jpg";
import monstera from "../../public/bg/monstera.jpg";

const PHOTOS = { monstera, leavesDark, leafDrops };

// Fixed leaf photo behind the page; the gradient darkens it so text on top keeps its contrast.
export function Backdrop({ photo }: { photo: keyof typeof PHOTOS }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <Image src={PHOTOS[photo]} alt="" fill priority placeholder="blur" sizes="100vw" className="object-cover opacity-70" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(12_22_17/0.45)_0%,rgb(12_22_17/0.82)_35%,#0c1611_70%)]" />
    </div>
  );
}
