import { ChefHat } from "lucide-react";
export default function Logo() {
  return (<span className="flex items-center gap-2 font-display text-xl font-bold">
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-terracotta-500 to-coral-400 text-white"><ChefHat size={20} /></span>
    Restaurant<span className="text-terracotta-500">OS</span></span>);
}
