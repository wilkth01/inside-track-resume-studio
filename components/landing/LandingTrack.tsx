import { ClipboardCheck, PencilRuler } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

const CARDS = [
  { id: "review", title: "Review My Resume", body: "Upload the resume you have. Get a score, line-by-line feedback and keywords for the job you want.", href: "/review", cta: "Start a Review", frame: "frame-blue", Icon: ClipboardCheck },
  { id: "build", title: "Build My Resume", body: "Start from scratch or from an old draft. Pick how much guidance you want, then download it.", href: "/build", cta: "Start Building", frame: "frame-yellow", Icon: PencilRuler },
];

/** Start node with a track that splits to the two main stations. The line draws once on load (static under reduced motion). */
export function LandingTrack() {
  return (
    <div className="relative">
      <div className="flex justify-center" aria-hidden="true">
        <span className="block h-[18px] w-[18px] rounded-full bg-wu-yellow" style={{ boxShadow: "0 0 0 3px var(--wu-dark-blue)" }} />
      </div>
      {/* The track: plain bars that scale into place (transform only), so the line weight stays exact at any width. */}
      <div className="relative hidden h-[72px] md:block" aria-hidden="true">
        <span className="lt lt-v absolute top-0 left-1/2 h-[37px] w-[3px] -translate-x-1/2 bg-wu-blue" style={{ "--d": "200ms" } as React.CSSProperties} />
        <span className="lt lt-hl absolute top-[34px] right-1/2 left-[22.5%] h-[3px] bg-wu-blue" style={{ "--d": "450ms" } as React.CSSProperties} />
        <span className="lt lt-hr absolute top-[34px] right-[22.5%] left-1/2 h-[3px] bg-wu-blue" style={{ "--d": "450ms" } as React.CSSProperties} />
        <span className="lt lt-v absolute top-[34px] left-[22.5%] h-[38px] w-[3px] -translate-x-1/2 bg-wu-blue" style={{ "--d": "750ms" } as React.CSSProperties} />
        <span className="lt lt-v absolute top-[34px] right-[22.5%] h-[38px] w-[3px] translate-x-1/2 bg-wu-blue" style={{ "--d": "750ms" } as React.CSSProperties} />
      </div>
      <div className="flex justify-center md:hidden" aria-hidden="true"><span className="lt lt-v block h-10 w-[3px] bg-wu-blue" style={{ "--d": "200ms" } as React.CSSProperties} /></div>
      <ul className="m-0 grid list-none gap-10 p-0 md:grid-cols-2 md:gap-[10%]">
        {CARDS.map(({ id, title, body, href, cta, frame, Icon }) => (
          <li key={id} className={`${frame} landing-card flex flex-col gap-3 p-7 md:p-8`}>
            <Icon size={34} className="text-wu-blue" aria-hidden="true" />
            <h2 className="m-0 text-3xl!">{title}</h2>
            <p className="m-0 flex-1 text-[17px] text-body">{body}</p>
            <div><ButtonLink href={href}>{cta}</ButtonLink></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
