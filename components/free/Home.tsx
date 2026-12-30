"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { APP } from "@/lib/base";

/** Someone who has started already wants their day, not the front page. ?stay=1 shows it anyway. */
const BACK = `(function(){try{if(${APP}||(["bp_profile","bp_skip","bp_lessons","uc_member"].some(function(k){return localStorage.getItem(k)})&&!/[?&]stay=1/.test(location.search))){var s=document.createElement("style");s.id="uc-back";s.textContent="body{visibility:hidden}";document.head.appendChild(s)}}catch(e){}})()`;
export function Back() {
  const router = useRouter();
  useEffect(() => {
    const s = document.getElementById("uc-back");
    if (s) router.replace("/today");
    return () => s?.remove();
  }, [router]);
  return <script dangerouslySetInnerHTML={{ __html: BACK }} />;
}
