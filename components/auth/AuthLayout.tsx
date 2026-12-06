import Image from "next/image";
import CareerCube from "@/components/CareerCube";
import type { ReactNode } from "react";

export default function AuthLayout({ title, description, mode, wide = false, children }: {
  title: string;
  description: string;
  mode: "register" | "login";
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="container-page auth-page" data-mode={mode} data-wide={wide || undefined}>
      <section className="onboarding" aria-labelledby="auth-title">
        <div className="geometry-layer"><CareerCube ambient /></div>
        <figure className="onboarding-art">
          <Image src="/images/career-onboarding.webp" alt="" fill sizes="(max-width: 767px) 90vw, (max-width: 1100px) 51vw, 540px" fetchPriority="low" />
          <figcaption>
            <strong>{mode === "register" ? "Step into your first role." : "Pick up where you left off."}</strong>
            <span>{mode === "register" ? "Build a profile. Find an internship. Follow your applications." : "Your shortlist and applications are waiting in your workspace."}</span>
          </figcaption>
        </figure>
        <div className="onboarding-form">
          <h1 id="auth-title">{title}</h1>
          <p className="onboarding-description">{description}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
