"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Textarea } from "@repo/ui/components/textarea";
import { Card } from "@repo/ui/components/card";
import { toast } from "sonner";
import {
  ApiError,
  createChallenge,
  uploadChallengeMedia,
  type MediaAsset,
} from "../../../lib/api";
import {
  AiAnalysisPending,
  AiMediaAnalysis,
} from "../../../components/media/ai-media-analysis";

const MAX_FILES = 8;

export default function NewChallengePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  // Analysis runs server-side during the upload request, so "analysing" is
  // simply the window while that request is in flight.
  const [analysing, setAnalysing] = useState(false);
  const [analysed, setAnalysed] = useState<MediaAsset[]>([]);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    district: "",
    locality: "",
    reporter_name: "",
    reporter_phone: "",
  });

  function update(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []).slice(0, MAX_FILES);
    setFiles(selected);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    try {
      const challenge = await createChallenge({
        title: form.title,
        description: form.description,
        location: { district: form.district, locality: form.locality },
        reporter_name: form.reporter_name || undefined,
        reporter_phone: form.reporter_phone || undefined,
      });

      setSubmittedId(challenge.id);

      if (files.length > 0) {
        setAnalysing(true);
        const results = await Promise.allSettled(
          files.map((file) => uploadChallengeMedia(challenge.id, file)),
        );
        setAnalysing(false);
        const failed = results.filter((r) => r.status === "rejected").length;
        if (failed > 0) {
          toast.error(`${failed} of ${files.length} file(s) failed to upload`);
        }
        const uploaded = results
          .filter(
            (r): r is PromiseFulfilledResult<MediaAsset> => r.status === "fulfilled",
          )
          .map((r) => r.value)
          .filter((asset) => asset.media_type === "image");
        setAnalysed(uploaded);
        if (uploaded.length > 0) {
          // Hold on the results so the reporter can read the assessment
          // before the page navigates away.
          toast.success("Challenge submitted — see the AI analysis below");
          return;
        }
      }

      toast.success("Challenge submitted for review");
      router.push(`/challenges/${challenge.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to submit challenge");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Report an Issue</h1>
      <p className="mt-1 text-sm text-slate-600">
        Describe the civic challenge — LokNiti will classify it and route it
        to the right team.
      </p>

      <Card className="mt-8 rounded-sm border-slate-200 p-6 shadow-none">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Title">
            <Input
              value={form.title}
              onChange={update("title")}
              placeholder="e.g. Broken handpump near school"
              minLength={5}
              maxLength={160}
              required
              disabled={loading}
            />
          </Field>

          <Field label="Description">
            <Textarea
              value={form.description}
              onChange={update("description")}
              placeholder="Describe the issue in detail — location landmarks, urgency, who's affected"
              minLength={10}
              maxLength={4000}
              rows={5}
              required
              disabled={loading}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="District">
              <Input
                value={form.district}
                onChange={update("district")}
                minLength={2}
                required
                disabled={loading}
              />
            </Field>
            <Field label="Locality">
              <Input
                value={form.locality}
                onChange={update("locality")}
                minLength={2}
                required
                disabled={loading}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Your name (optional)">
              <Input
                value={form.reporter_name}
                onChange={update("reporter_name")}
                disabled={loading}
              />
            </Field>
            <Field label="Phone (optional)">
              <Input
                value={form.reporter_phone}
                onChange={update("reporter_phone")}
                placeholder="10-digit mobile number"
                pattern="[6-9]\d{9}"
                disabled={loading}
              />
            </Field>
          </div>

          <Field label="Photo/video/audio evidence (optional, up to 8 files)">
            <Input
              type="file"
              accept="image/*,video/*,audio/*,.pdf"
              multiple
              onChange={handleFilesChange}
              disabled={loading}
            />
            {files.length > 0 && (
              <p className="mt-1 text-xs text-slate-500">
                {files.length} file{files.length === 1 ? "" : "s"} selected
              </p>
            )}
          </Field>

          <Button
            type="submit"
            disabled={loading || analysed.length > 0}
            className="w-full rounded-sm bg-black text-white hover:bg-slate-800"
          >
            {loading ? "Submitting…" : "Submit Challenge"}
          </Button>
        </form>
      </Card>

      {(analysing || analysed.length > 0) && (
        <section className="mt-6">
          <h2 className="text-sm font-medium tracking-tight text-slate-900">
            AI Media Analysis
          </h2>
          <div className="mt-2 space-y-3">
            {analysing && <AiAnalysisPending />}
            {analysed.map((asset) => (
              <div key={asset.id}>
                <p className="mb-1 text-xs text-slate-500">
                  {asset.original_filename ?? asset.id}
                </p>
                <AiMediaAnalysis analysis={asset.analysis} />
              </div>
            ))}
          </div>
          {analysed.length > 0 && (
            <Button
              type="button"
              onClick={() => submittedId && router.push(`/challenges/${submittedId}`)}
              className="mt-4 w-full rounded-sm bg-black text-white hover:bg-slate-800"
            >
              View report
            </Button>
          )}
        </section>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-normal">{label}</label>
      {children}
    </div>
  );
}
