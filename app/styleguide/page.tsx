import { Button } from "@/components/ui/Button";
import { SectionHeading, Eyebrow } from "@/components/ui/Typography";
import { BracketBox, StatCard } from "@/components/ui/Boxes";
import { TrackProgress, TrackLoader, EmptyState } from "@/components/ui/Track";
import { Logo } from "@/components/chrome/Logo";

export const metadata = { title: "Style Guide" };

const SWATCHES: Array<[string, string]> = [
  ["--wu-blue", "WU Blue"], ["--wu-yellow", "WU Yellow"], ["--wu-dark-blue", "Navy"], ["--wu-light-blue", "Light Blue"],
  ["--blue-50", "Blue 50"], ["--blue-100", "Blue 100"], ["--blue-600", "Blue 600"], ["--blue-700", "Blue 700"],
  ["--neutral-50", "Neutral 50"], ["--neutral-200", "Neutral 200"], ["--neutral-600", "Neutral 600"], ["--neutral-700", "Neutral 700"],
  ["--success-500", "Success"], ["--warning-500", "Warning"], ["--danger-500", "Danger"],
];

export default function StyleguidePage() {
  return (
    <div className="container-page py-12">
      <SectionHeading as="h1" eyebrow="Developer Reference" title="Style Guide" deck="Tokens, type and core components as wired into this app. Values come from brand/tokens.css." />

      <section className="mb-12">
        <h2>Color</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {SWATCHES.map(([v, n]) => (
            <div key={v} className="card">
              <div className="h-16" style={{ background: `var(${v})` }} />
              <div className="p-3 text-xs"><strong className="block text-heading">{n}</strong><code>{v}</code></div>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-12">
        <h2>Type</h2>
        <p className="hero m-0 text-heading">Hero 82</p>
        <h1>Heading One</h1>
        <h2>Heading Two</h2>
        <h3>Heading Three</h3>
        <Eyebrow>Eyebrow Label</Eyebrow>
        <p className="max-w-[760px]">Body copy runs 17px with 1.65 leading in Barlow Regular. You write in second person, keep it plain, and end each page by asking for one concrete thing.</p>
        <blockquote className="max-w-[760px]">&ldquo;Arvo carries quotes and subheads.&rdquo;</blockquote>
        <p className="mt-6 font-condensed text-5xl font-black uppercase text-navy">My Inside Track</p>
      </section>

      <section className="mb-12">
        <h2>Buttons</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Start Building</Button>
          <Button variant="accent">Review My Resume</Button>
          <Button variant="secondary">Save Draft</Button>
          <Button variant="ghost">Skip Station</Button>
          <Button loading>Scoring</Button>
          <Button disabled>Disabled</Button>
          <Button variant="danger">Delete Entry</Button>
        </div>
        <div className="mt-4 inline-flex gap-3 bg-navy p-4"><Button variant="inverse">Book a Counselor</Button><Button variant="accent">Finish My Resume</Button></div>
      </section>

      <section className="mb-12 grid gap-6 md:grid-cols-3">
        <div className="frame-blue p-6"><h3>Royal Blue Frame</h3><p className="m-0 text-secondary">Primary choice card.</p></div>
        <div className="frame-yellow p-6"><h3>Yellow Frame</h3><p className="m-0 text-secondary">Primary choice card.</p></div>
        <div className="frame-navy p-6"><h3>Navy Frame</h3><p className="m-0 text-secondary">Primary choice card.</p></div>
        <BracketBox><h3>Bracket Box</h3><p className="m-0 text-secondary">Secondary panels and empty states.</p></BracketBox>
        <StatCard value="93%" label="of the undergrad Class of 2025 achieved career goals within 6 months" source="Placeholder: CDD to confirm" />
        <div className="card p-6"><span className="tag tag-blue">Teamwork</span> <span className="tag tag-navy">Leadership</span> <span className="tag tag-missing">Missing: SQL</span> <span className="tag tag-warn">Weak phrase</span></div>
      </section>

      <section className="mb-12">
        <h2>Progress And Loading</h2>
        <TrackProgress steps={["Upload", "Review Type", "Processing", "Results"]} current={2} />
        <TrackLoader label="Scoring your resume" />
        <EmptyState title="No Resumes Yet" body="Start one and it will show up here." action={<Button>Start Building</Button>} />
      </section>

      <section className="mb-12">
        <h2>Form Field</h2>
        <div className="grid max-w-xl gap-4">
          <div><label className="field-label" htmlFor="sg1">Organization</label><input id="sg1" className="field" placeholder="e.g. Campus Dining" /><p className="field-tip m-0">Use the official name.</p></div>
          <div><label className="field-label" htmlFor="sg2">Email</label><input id="sg2" className="field" aria-invalid="true" defaultValue="jordan@" /><p className="field-error m-0">Enter a full email address, like name@widener.edu.</p></div>
        </div>
      </section>

      <section>
        <h2>Logo</h2>
        <div className="flex flex-wrap items-center gap-10">
          <div className="p-7"><Logo height={36} /></div>
          <div className="bg-navy p-7"><Logo height={36} variant="white" /></div>
          <div className="bg-navy p-7"><Logo lockup="stacked" height={80} variant="whiteBlueShield" /></div>
        </div>
      </section>
    </div>
  );
}
