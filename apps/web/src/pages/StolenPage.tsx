import { Callout } from "../components/Callout.tsx";
import { useDocumentTitle } from "../documentTitle.ts";
import { useI18n } from "../i18n/context.ts";
import { useStolenText, type StolenMessages } from "../i18n/stolenText.ts";
import { Icon } from "../icons/Icon.tsx";
import { officialLinks, POLICE_PHONE, type OfficialLink } from "./stolenLinks.ts";

type Key = keyof StolenMessages;

interface Step {
  title: Key;
  text: Key[];
  moped: Key;
  links: OfficialLink[];
  phone?: boolean;
}

const steps: Step[] = [
  { title: "depotTitle", text: ["depotText", "depotLimit"], moped: "depotMoped", links: [officialLinks.depotSearch, officialLinks.depotCity] },
  { title: "detailsTitle", text: ["detailsText", "detailsMissing"], moped: "detailsMoped", links: [] },
  { title: "reportTitle", text: ["reportText", "reportNotOnline"], moped: "reportMoped", links: [officialLinks.reportBike, officialLinks.reportMoped], phone: true },
  { title: "registerTitle", text: ["registerText", "registerCheck"], moped: "registerMoped", links: [officialLinks.register, officialLinks.buyMoped] },
  { title: "insuranceTitle", text: ["insuranceText"], moped: "insuranceMoped", links: [] },
];

const bikeTips: Key[] = ["parkingFrame", "parkingChain", "parkingIndoors", "parkingBusy", "parkingRack", "parkingNumber"];
const mopedTips: Key[] = ["parkingMopedLocks", "parkingMopedIndoors", "parkingMopedMark"];

const bikeParkLinks: OfficialLink[] = [officialLinks.bikeParksMap, officialLinks.bikeParksCity, officialLinks.bikeParksStation];

const sourceLinks: OfficialLink[] = [
  officialLinks.government,
  officialLinks.depotPolice,
  officialLinks.bikeCity,
  officialLinks.reportEnglish,
  officialLinks.onlineFaq,
  officialLinks.registerInfo,
  officialLinks.tipsBike,
  officialLinks.tipsMoped,
];

function OfficialLinkItem({ link }: { link: OfficialLink }) {
  const { locale } = useI18n();
  const text = useStolenText();
  const language = link.language[locale];
  return (
    <li>
      <a href={link.href[locale]} hrefLang={language}>
        <span className="guide-link-text">
          <span>{text(link.label)}</span>{" "}
          <span className="guide-link-site">
            {link.site}
            {language === "nl" && locale !== "nl" && `, ${text("inDutch")}`}
          </span>
        </span>
        <Icon name="external" size={20} />
      </a>
    </li>
  );
}

function PoliceCallItem() {
  const text = useStolenText();
  return (
    <li>
      <a href={POLICE_PHONE}>
        <span className="guide-link-text">
          <span>{text("linkCall")}</span> <span className="guide-link-site">{text("linkCallNote")}</span>
        </span>
      </a>
    </li>
  );
}

function StepItem({ step }: { step: Step }) {
  const text = useStolenText();
  return (
    <li className="guide-step">
      <h3>{text(step.title)}</h3>
      {step.text.map((key) => (
        <p key={key}>{text(key)}</p>
      ))}
      <p className="guide-moped">
        <strong>{text("mopedLabel")}</strong> {text(step.moped)}
      </p>
      {(step.links.length > 0 || step.phone) && (
        <ul className="guide-links">
          {step.links.map((link) => (
            <OfficialLinkItem key={link.label} link={link} />
          ))}
          {step.phone && <PoliceCallItem />}
        </ul>
      )}
    </li>
  );
}

function Tips({ heading, tips }: { heading: Key; tips: Key[] }) {
  const text = useStolenText();
  return (
    <>
      <h3>{text(heading)}</h3>
      <ul className="guide-tips">
        {tips.map((key) => (
          <li key={key}>{text(key)}</li>
        ))}
      </ul>
    </>
  );
}

function BikeParks() {
  const text = useStolenText();
  return (
    <>
      <h3>{text("bikeParksHeading")}</h3>
      <p>{text("bikeParksText")}</p>
      <p>{text("bikeParksRules")}</p>
      <ul className="guide-links">
        {bikeParkLinks.map((link) => (
          <OfficialLinkItem key={link.label} link={link} />
        ))}
      </ul>
    </>
  );
}

export function StolenPage() {
  const text = useStolenText();
  useDocumentTitle(text("documentTitle"));

  return (
    <article className="page about-page guide-page">
      <header className="about-header">
        <h1 tabIndex={-1}>{text("heading")}</h1>
        <p className="page-intro">{text("intro")}</p>
        <p className="about-updated">
          <strong>{text("urgentTitle")}</strong> {text("urgent")}
        </p>
      </header>

      <section className="about-section" aria-labelledby="stolen-steps">
        <h2 id="stolen-steps">{text("stepsHeading")}</h2>
        <ol className="guide-steps">
          {steps.map((step) => (
            <StepItem key={step.title} step={step} />
          ))}
        </ol>
        <Callout>
          <strong>{text("whyTitle")}</strong> {text("why")}
        </Callout>
      </section>

      <section className="about-section" aria-labelledby="stolen-parking">
        <h2 id="stolen-parking">{text("parkingHeading")}</h2>
        <Tips heading="parkingBikeHeading" tips={bikeTips} />
        <BikeParks />
        <Tips heading="parkingMopedHeading" tips={mopedTips} />
      </section>

      <section className="about-section" aria-labelledby="stolen-sources">
        <h2 id="stolen-sources">{text("linksHeading")}</h2>
        <p>{text("linksNote")}</p>
        <ul className="guide-links">
          {sourceLinks.map((link) => (
            <OfficialLinkItem key={link.label} link={link} />
          ))}
        </ul>
      </section>
    </article>
  );
}
