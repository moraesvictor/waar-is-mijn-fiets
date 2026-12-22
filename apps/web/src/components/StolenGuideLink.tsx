import { useI18n } from "../i18n/context.ts";
import { useStolenText } from "../i18n/stolenText.ts";
import { Icon } from "../icons/Icon.tsx";
import { Link } from "../Link.tsx";
import { routePath } from "../router.ts";

export function StolenGuideLink() {
  const { locale } = useI18n();
  const text = useStolenText();
  return (
    <p className="guide-entry">
      <Link href={routePath(locale, "stolen")}>
        {text("detailLink")}
        <Icon name="chevron" size={20} />
      </Link>
    </p>
  );
}
