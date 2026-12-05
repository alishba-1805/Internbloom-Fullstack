import Image from "next/image";
import { googleLogin } from "@/app/actions/session";
import { googleEnabled } from "@/auth";

export default function GoogleButton({ callback }: { callback: string }) {
  if (!googleEnabled) return null;

  return (
    <form action={googleLogin} className="google-signin">
      <input type="hidden" name="callbackUrl" value={callback} />
      <button type="submit" className="google-signin-button" aria-label="Sign in with Google">
        <Image src="/images/google-signin-dark.png" alt="" width={180} height={40} />
      </button>
    </form>
  );
}
