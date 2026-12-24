"use client";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
export default function RevenueChart({ data }: { data: { day: string; revenue: number }[] }) {
  return (<div className="h-64"><ResponsiveContainer><AreaChart data={data}>
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2FB67C" stopOpacity={0.4} /><stop offset="100%" stopColor="#2FB67C" stopOpacity={0} /></linearGradient></defs>
    <CartesianGrid strokeDasharray="3 3" stroke="#F3E9D6" /><XAxis dataKey="day" stroke="#8C7B6F" fontSize={12} /><YAxis stroke="#8C7B6F" fontSize={12} />
    <Tooltip /><Area type="monotone" dataKey="revenue" stroke="#1F9A65" strokeWidth={2} fill="url(#g)" /></AreaChart></ResponsiveContainer></div>);
}
