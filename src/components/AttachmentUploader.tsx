"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AttachmentUploader({ ticketId }: { ticketId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    for (const file of files) {
      if (file.size > 20 * 1024 * 1024) {
        setError(`${file.name} ใหญ่เกิน 20 MB`);
        continue;
      }
      const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
      const path = `${ticketId}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from("attachments").upload(path, file, { contentType: file.type || undefined });
      if (up.error) {
        setError(`อัปโหลด ${file.name} ไม่สำเร็จ: ${up.error.message}`);
        continue;
      }
      const { data: claims } = await supabase.auth.getClaims();
      const ins = await supabase
        .from("attachments")
        .insert({ ticket_id: ticketId, file_name: file.name, file_path: path, uploaded_by: claims?.claims.sub });
      if (ins.error) setError(`บันทึก ${file.name} ไม่สำเร็จ: ${ins.error.message}`);
    }
    e.target.value = "";
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="no-print">
      <label className="btn cursor-pointer bg-yellow-400 text-slate-900 hover:bg-yellow-500">
        {busy ? "กำลังอัปโหลด..." : "แนบไฟล์"}
        <input type="file" multiple className="hidden" onChange={onChange} disabled={busy} />
      </label>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
