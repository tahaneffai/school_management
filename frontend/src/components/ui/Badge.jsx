import { useLang } from "../../contexts/LanguageContext";

const styles = {
  active: "bg-green-100 text-green-700",
  inactive: "bg-red-100 text-red-600",
  justified: "bg-blue-100 text-blue-700",
  unjustified: "bg-orange-100 text-orange-700",
};

const labelKeys = {
  active: "badgeActive",
  inactive: "badgeInactive",
  justified: "badgeJustified",
  unjustified: "badgeUnjustified",
};

export default function Badge({ variant = "active", children }) {
  const { t } = useLang();
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[variant]}`}>
      {children ?? t[labelKeys[variant]]}
    </span>
  );
}
