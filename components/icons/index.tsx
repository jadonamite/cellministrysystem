import type { SVGProps } from "react";
import {
  AddressBookIcon, ArrowRightIcon, ArrowUpRightIcon, CalendarBlankIcon, CalendarStarIcon, CaretDownIcon,
  CaretLeftIcon, CaretRightIcon, CaretUpIcon, ChatCircleIcon, ChatTextIcon, CheckCircleIcon, CheckIcon,
  ClipboardTextIcon, ClockIcon, DownloadSimpleIcon, GearSixIcon, MagnifyingGlassIcon, MapPinIcon, MoonIcon,
  PaperPlaneTiltIcon, PencilSimpleIcon, PhoneIcon, PhoneOutgoingIcon, PlusIcon, ShieldCheckIcon, SignOutIcon,
  SquaresFourIcon, SunIcon, TargetIcon, UserCircleIcon, UserIcon, UserPlusIcon, UsersThreeIcon, WarningCircleIcon,
  WarningIcon, XIcon, LinkSimpleIcon, ShareFatIcon, MicrophoneIcon, CardsIcon, HandshakeIcon,
  CalendarPlusIcon, ListBulletsIcon, ArrowCounterClockwiseIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export { WhatsappIcon, PhoneSolidIcon } from "./brand";

// Phosphor: fill for pictures, bold for arrows, carets and marks.
const ICONS = {
  dashboard: [SquaresFourIcon, "fill"],
  teams: [UsersThreeIcon, "fill"],
  followups: [ClipboardTextIcon, "fill"],
  contacts: [AddressBookIcon, "fill"],
  events: [CalendarStarIcon, "fill"],
  call: [PhoneIcon, "fill"],
  "phone-outgoing": [PhoneOutgoingIcon, "fill"],
  add: [PlusIcon, "bold"],
  edit: [PencilSimpleIcon, "fill"],
  send: [PaperPlaneTiltIcon, "fill"],
  search: [MagnifyingGlassIcon, "bold"],
  settings: [GearSixIcon, "fill"],
  target: [TargetIcon, "fill"],
  clock: [ClockIcon, "fill"],
  calendar: [CalendarBlankIcon, "fill"],
  user: [UserIcon, "fill"],
  "user-plus": [UserPlusIcon, "fill"],
  sms: [ChatTextIcon, "fill"],
  message: [ChatCircleIcon, "fill"],
  warning: [WarningIcon, "fill"],
  success: [CheckCircleIcon, "fill"],
  error: [WarningCircleIcon, "fill"],
  "chevron-left": [CaretLeftIcon, "bold"],
  "chevron-right": [CaretRightIcon, "bold"],
  "chevron-down": [CaretDownIcon, "bold"],
  "chevron-up": [CaretUpIcon, "bold"],
  close: [XIcon, "bold"],
  "arrow-up-right": [ArrowUpRightIcon, "bold"],
  moon: [MoonIcon, "fill"],
  sun: [SunIcon, "fill"],
  check: [CheckIcon, "bold"],
  pin: [MapPinIcon, "fill"],
  download: [DownloadSimpleIcon, "bold"],
  "user-circle": [UserCircleIcon, "fill"],
  "shield-check": [ShieldCheckIcon, "fill"],
  "arrow-right": [ArrowRightIcon, "bold"],
  logout: [SignOutIcon, "bold"],
  link: [LinkSimpleIcon, "bold"],
  share: [ShareFatIcon, "fill"],
  mic: [MicrophoneIcon, "fill"],
  cards: [CardsIcon, "fill"],
  handoff: [HandshakeIcon, "fill"],
  "calendar-add": [CalendarPlusIcon, "fill"],
  list: [ListBulletsIcon, "bold"],
  undo: [ArrowCounterClockwiseIcon, "bold"],
} satisfies Record<string, [PhosphorIcon, "fill" | "bold"]>;

export type IconName = keyof typeof ICONS;

// The one entry point for icons: swap the app's icon language here, not per file. Colour follows currentColor.
export function Icon({ name, className, ...props }: { name: IconName; className?: string } & SVGProps<SVGSVGElement>) {
  const [Glyph, weight] = ICONS[name];
  return <Glyph weight={weight} aria-hidden className={cn("size-5 shrink-0", className)} {...(props as object)} />;
}

// Loading spinner drawn to match the icon set.
export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={cn("size-4 shrink-0 animate-spin", className)}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity=".25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
