"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Textarea } from "@repo/ui/components/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  ApiError,
  listChallengeMedia,
  requestDeploymentOtp,
  verifyDeployment,
  type MediaAsset,
  type OtpRequestResult,
  type Project,
} from "../../../lib/api";

const VERIFY_ROLES = new Set(["panchayat", "admin"]);

export function DeploymentSection({
  project,
  role,
  onVerified,
}: {
  project: Project;
  role: string | undefined;
  onVerified: (project: Project) => void;
}) {
  const [photos, setPhotos] = useState<MediaAsset[]>([]);
  const [otpResult, setOtpResult] = useState<OtpRequestResult | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [form, setForm] = useState({
    otp: "",
    media_asset_id: "",
    latitude: "",
    longitude: "",
    notes: "",
  });

  const canVerify = role && VERIFY_ROLES.has(role);

  useEffect(() => {
    if (!canVerify || project.deployment_verified) return;
    listChallengeMedia(project.challenge_id)
      .then((media) => setPhotos(media.filter((m) => m.media_type === "image")))
      .catch(() => {
        // Photo list is only needed to populate the select — fail silently.
      });
  }, [canVerify, project.challenge_id, project.deployment_verified]);

  if (!canVerify || project.deployment_verified) return null;

  async function handleRequestOtp() {
    setRequesting(true);
    try {
      const result = await requestDeploymentOtp(project.id);
      setOtpResult(result);
      toast.success("Verification code requested");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to request verification code");
    } finally {
      setRequesting(false);
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      toast.error("Geolocation isn't available in this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((p) => ({
          ...p,
          latitude: String(position.coords.latitude),
          longitude: String(position.coords.longitude),
        }));
      },
      () => toast.error("Failed to read current location"),
    );
  }

  async function handleVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!otpResult) return;
    if (!form.media_asset_id) {
      toast.error("Select a verification photo");
      return;
    }
    setVerifying(true);
    try {
      const updated = await verifyDeployment(project.id, {
        otp_id: otpResult.otp_id,
        otp: form.otp,
        media_asset_id: form.media_asset_id,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        notes: form.notes.trim() || undefined,
      });
      onVerified(updated);
      toast.success("Deployment verified in the field");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to verify deployment");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <section>
      <h2 className="font-medium">Field Deployment Verification</h2>
      <Card className="mt-3 rounded-sm border-border p-4 shadow-none">
        {!otpResult ? (
          <Button size="sm" variant="outline" className="rounded-sm" disabled={requesting} onClick={handleRequestOtp}>
            {requesting ? "Requesting…" : "Request verification code"}
          </Button>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">{otpResult.delivery_status}</Badge>
              {otpResult.development_code && (
                <span>Dev code: {otpResult.development_code}</span>
              )}
            </div>
            <form onSubmit={handleVerify} className="mt-3 space-y-2">
              <Input
                placeholder="6-digit verification code"
                value={form.otp}
                onChange={(e) => setForm((p) => ({ ...p, otp: e.target.value }))}
                pattern="\d{6}"
                required
                disabled={verifying}
              />
              <Select
                value={form.media_asset_id}
                onValueChange={(v) => setForm((p) => ({ ...p, media_asset_id: v }))}
              >
                <SelectTrigger className="rounded-sm">
                  <SelectValue placeholder="Select verification photo" />
                </SelectTrigger>
                <SelectContent>
                  {photos.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.original_filename ?? m.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Input
                  placeholder="Latitude"
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                  required
                  disabled={verifying}
                />
                <Input
                  placeholder="Longitude"
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                  required
                  disabled={verifying}
                />
                <Button type="button" size="sm" variant="outline" className="shrink-0 rounded-sm" onClick={useMyLocation}>
                  Use my location
                </Button>
              </div>
              <Textarea
                placeholder="Notes (optional)"
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                rows={2}
                disabled={verifying}
              />
              <Button type="submit" disabled={verifying} className="rounded-sm">
                {verifying ? "Verifying…" : "Verify deployment"}
              </Button>
            </form>
          </>
        )}
      </Card>
    </section>
  );
}
