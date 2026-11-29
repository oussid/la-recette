import {
  ArrowDown,
  ArrowUp,
  BadgePercent,
  Banknote,
  Bike,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleExclamationPoint,
  ClipboardList,
  Clock,
  Copy,
  Ellipsis,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  KeyRound,
  LayoutGrid,
  Link2Off,
  LogOut,
  MailCheck,
  Maximize2,
  MapPin,
  MessageCircle,
  Minus,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  Sandwich,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Trash,
  User,
  Utensils,
  X,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import type { Fulfilment } from "@/lib/order-status";
import { cn } from "@/lib/utils";

/**
 * The app's icons: Lucide (the set shadcn uses), 20px unless the class says otherwise.
 * Decorative by default; the control around an icon carries the label.
 */
function appIcon(Icon: LucideIcon) {
  const AppIcon = ({ className, ...props }: LucideProps) => <Icon className={cn("size-5 shrink-0", className)} {...props} />;
  AppIcon.displayName = Icon.displayName;
  return AppIcon;
}

function mirrored(Icon: LucideIcon) {
  const AppIcon = appIcon(Icon);
  const Mirrored = ({ className, ...props }: LucideProps) => <AppIcon className={cn("rtl:-scale-x-100", className)} {...props} />;
  Mirrored.displayName = Icon.displayName;
  return Mirrored;
}

export const SearchIcon = appIcon(Search);
export const UserIcon = appIcon(User);
export const PlusIcon = appIcon(Plus);
export const MinusIcon = appIcon(Minus);
export const CloseIcon = appIcon(X);
export const CheckIcon = appIcon(Check);
/** "Back" and "forward" point the way the page reads: mirrored in right-to-left languages. */
export const BackIcon = mirrored(ChevronLeft);
export const ForwardIcon = mirrored(ChevronRight);
export const BagIcon = appIcon(ShoppingBag);
export const ClockIcon = appIcon(Clock);
export const BikeIcon = appIcon(Bike);
export const StoreIcon = appIcon(Store);
export const DishIcon = appIcon(Utensils);
export const TrashIcon = appIcon(Trash);
export const ExpandIcon = appIcon(Maximize2);
export const MapPinIcon = appIcon(MapPin);
export const BanknoteIcon = appIcon(Banknote);
export const NoteIcon = appIcon(Pencil);
export const ChatIcon = appIcon(MessageCircle);
export const ReceiptIcon = appIcon(ReceiptText);
export const AlertIcon = appIcon(CircleExclamationPoint);
export const EyeIcon = appIcon(Eye);
export const EyeOffIcon = appIcon(EyeOff);
export const SettingsIcon = appIcon(Settings);
export const LogOutIcon = appIcon(LogOut);
export const ImageIcon = appIcon(ImagePlus);
export const ChevronDownIcon = appIcon(ChevronDown);
export const ArrowUpIcon = appIcon(ArrowUp);
export const ArrowDownIcon = appIcon(ArrowDown);
export const MoreIcon = appIcon(Ellipsis);
export const ExternalLinkIcon = appIcon(ExternalLink);
export const PhoneIcon = appIcon(Phone);
export const CalendarIcon = appIcon(CalendarClock);
export const CopyIcon = appIcon(Copy);
export const GripIcon = appIcon(GripVertical);

// Account and passwords
export const KeyIcon = appIcon(KeyRound);
export const MailSentIcon = appIcon(MailCheck);
export const SecureIcon = appIcon(ShieldCheck);
export const BrokenLinkIcon = appIcon(Link2Off);

// Admin sections
export const OrdersIcon = appIcon(ClipboardList);
export const ProductsIcon = appIcon(Sandwich);
export const CategoriesIcon = appIcon(LayoutGrid);
export const DealsIcon = appIcon(BadgePercent);
export const OptionsIcon = appIcon(SlidersHorizontal);

/** How the order is handed over: a bike for delivery, the shop front for pickup. */
export const FulfilmentIcon = ({ fulfilment, ...props }: LucideProps & { fulfilment: Fulfilment }) =>
  fulfilment === "delivery" ? <BikeIcon {...props} /> : <StoreIcon {...props} />;
