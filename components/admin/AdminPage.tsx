import { ScreenMeta, type HelpTab } from "./ScreenMeta";

type Props = {
  title: string;
  /** Buttons next to the title, e.g. "Add New Post" (WordPress's page-title-action). */
  actions?: React.ReactNode;
  description?: React.ReactNode;
  screenOptions?: React.ReactNode;
  help?: HelpTab[];
  helpSidebar?: React.ReactNode;
  children: React.ReactNode;
};

/** Standard admin screen frame: Screen Options/Help tabs, title row, then content. */
export function AdminPage({ title, actions, description, screenOptions, help, helpSidebar, children }: Props) {
  return (
    <div className="mx-auto max-w-[1400px]">
      {(screenOptions || help) && <ScreenMeta screenOptions={screenOptions} help={help} helpSidebar={helpSidebar} />}
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-ink">{title}</h1>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        {description && <p className="w-full text-[15px] text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}

/** Default "For more information" column for Help panels. */
export function HelpSidebar() {
  return (
    <>
      <p className="mb-2 font-semibold text-ink">For more information:</p>
      <p>Ask your site administrator, or contact the developer who set up the site.</p>
    </>
  );
}
