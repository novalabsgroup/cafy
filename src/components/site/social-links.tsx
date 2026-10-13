import {
  FacebookLogo,
  InstagramLogo,
  SnapchatLogo,
  TiktokLogo,
  XLogo,
  YoutubeLogo,
} from "@phosphor-icons/react/ssr";
import type { SiteSettingsRow } from "@/lib/database.types";
import { safeHref } from "@/lib/urls";
import { cn } from "@/components/ui/cn";

const NETWORKS = [
  { key: "instagram_url", label: "Instagram", Icon: InstagramLogo },
  { key: "facebook_url", label: "Facebook", Icon: FacebookLogo },
  { key: "tiktok_url", label: "TikTok", Icon: TiktokLogo },
  { key: "x_url", label: "X", Icon: XLogo },
  { key: "youtube_url", label: "YouTube", Icon: YoutubeLogo },
  { key: "snapchat_url", label: "Snapchat", Icon: SnapchatLogo },
] as const;

export function socialLinks(settings: SiteSettingsRow) {
  return NETWORKS.flatMap((n) => {
    const href = safeHref(settings[n.key]);
    return href ? [{ ...n, href }] : [];
  });
}

/** Renders only the networks that have a valid link; nothing at all otherwise. */
export function SocialLinks({ settings, className }: { settings: SiteSettingsRow; className?: string }) {
  const links = socialLinks(settings);
  if (!links.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)}>
      {links.map(({ key, label, Icon, href }) => (
        <li key={key}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="pressable inline-flex size-11 items-center justify-center rounded-full border border-line text-ink hover:bg-surface-2"
          >
            <Icon className="size-5" />
          </a>
        </li>
      ))}
    </ul>
  );
}
