type Props = { type?: "info" | "error" | "success"; children: React.ReactNode };

const styles = {
  info: "border-brand-green/20 bg-brand-cream/50 text-ink",
  error: "border-red-200 bg-red-50 text-red-900",
  success: "border-green-200 bg-green-50 text-green-900",
};

const icons = {
  info: <path d="M12 16v-4m0-4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" />,
  error: <path d="M12 8v4m0 4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" />,
  success: <path d="m9 12 2 2 4-4m7 2a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" />,
};

/** Message box above the auth forms. */
export function AuthNotice({ type = "info", children }: Props) {
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`mb-5 flex gap-3 rounded-lg border px-4 py-3 text-sm leading-relaxed ${styles[type]}`}
    >
      <svg
        className="mt-0.5 size-[18px] shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {icons[type]}
      </svg>
      <div>{children}</div>
    </div>
  );
}
