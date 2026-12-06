import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return <>
    <PageHeader width="reading" title="Contact" description="Contact the InternBloom student project team." />
    <div className="container-page page-reading legal-copy">
      <address className="space-y-3 not-italic">
        <p>FAST-NUCES, A.K. Brohi Road, H-11/4, Islamabad, Pakistan.</p>
        <p><a className="text-leaf underline" href="tel:+923295033541">03295033541</a></p>
        <p><a className="text-leaf underline" href="mailto:i242036@isb.nu.edu.pk">i242036@isb.nu.edu.pk</a></p>
      </address>
      <p>InternBloom is an independent CS4032 academic project. FAST-NUCES does not operate it as an official recruitment service.</p>
    </div>
  </>;
}
