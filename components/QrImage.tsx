"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
export default function QrImage({ value }: { value: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => { QRCode.toDataURL(value, { width: 160, margin: 1 }).then(setSrc).catch(() => setSrc("")); }, [value]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt={`QR code for ${value}`} width={120} height={120} className="mx-auto" /> : <div className="mx-auto h-[120px] w-[120px]" />;
}
