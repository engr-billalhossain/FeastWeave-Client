import {
  BriefcaseBusiness,
  Cake,
  ChefHat,
  Coffee,
  CookingPot,
  Heart,
  Leaf,
  PartyPopper,
  Soup,
  Trees,
  Users,
  Utensils,
} from "lucide-react";

export const categoryIcons = [
  { id: "utensils", label: "Utensils", Icon: Utensils },
  { id: "soup", label: "Soup", Icon: Soup },
  { id: "cake", label: "Cake", Icon: Cake },
  { id: "heart", label: "Heart", Icon: Heart },
  { id: "briefcase-business", label: "Briefcase", Icon: BriefcaseBusiness },
  { id: "trees", label: "Trees", Icon: Trees },
  { id: "users", label: "People", Icon: Users },
  { id: "chef-hat", label: "Chef’s hat", Icon: ChefHat },
  { id: "coffee", label: "Coffee", Icon: Coffee },
  { id: "cooking-pot", label: "Cooking pot", Icon: CookingPot },
  { id: "party-popper", label: "Celebration", Icon: PartyPopper },
  { id: "leaf", label: "Leaf", Icon: Leaf },
];

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = categoryIcons.find((item) => item.id === name)?.Icon ?? Utensils;
  return <Icon aria-hidden="true" strokeWidth={1.6} className={className} />;
}
