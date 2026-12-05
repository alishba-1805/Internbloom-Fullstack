import Image from "next/image";

export default function CompanyLogo({ company, size = 48 }: { company: { logoUrl: string | null; name: string }; size?: number }) {
  if (company.logoUrl) {
    return <Image src={company.logoUrl} alt="" width={size} height={size} className="aspect-square shrink-0 rounded-xl bg-white object-contain" />;
  }
  const initials = company.name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return <span aria-hidden="true" style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-xl bg-sage font-semibold text-forest">
    {initials}
  </span>;
}
