import { UploadForm } from "@/components/admin/UploadForm";

export const dynamic = "force-dynamic";

export default function UploadPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Upload the monthly file</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Choose the updated Excel workbook. It&apos;s checked before anything changes — nothing goes live until you
          publish it from the preview screen.
        </p>
      </div>
      <UploadForm />
    </div>
  );
}
