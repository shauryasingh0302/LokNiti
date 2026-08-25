"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@repo/auth";
import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Input } from "@repo/ui/components/input";
import { Textarea } from "@repo/ui/components/textarea";
import { toast } from "sonner";
import { Check, AlertCircle, HelpCircle, MessageSquare, Award, Navigation, Key } from "lucide-react";
import {
  accessChallengeMedia,
  analyzeChallengeMedia,
  ApiError,
  createProject,
  getChallenge,
  listChallengeMedia,
  transcribeChallengeMedia,
  listProjects,
  getProjectWorkspace,
  postProjectMessage,
  listSchemeMatches,
  runSchemeMatch,
  requestDeploymentOtp,
  verifyDeployment,
  supportChallenge,
  unsupportChallenge,
  type Challenge,
  type MediaAsset,
  type Project,
  type ProjectMessage,
  type SchemeMatch,
} from "../../../lib/api";
import { formatDate, statusLabel, titleCase } from "../../../lib/format";
import { AiMediaAnalysis } from "../../../components/media/ai-media-analysis";
import { DeleteChallengeButton } from "../../../components/challenges/delete-challenge-button";

const CLAIMABLE_STATUSES = new Set(["verified", "matched", "received"]);
const CLAIM_ROLES = new Set(["faculty", "admin"]);
const MEDIA_VIEW_ROLES = new Set(["faculty", "panchayat", "government", "admin"]);
const TRANSCRIBE_ROLES = new Set(["faculty", "government", "admin"]);
const VERIFICATION_ROLES = new Set(["panchayat", "admin"]);
// Reviewer roles get the provider/model/duplicate-likelihood/raw detail on
// each AI assessment, and the retry control. Citizens get the summary only.
const ANALYSIS_DETAIL_ROLES = new Set(["faculty", "panchayat", "government", "admin"]);

export default function ChallengeDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Project details (if claimed)
  const [project, setProject] = useState<Project | null>(null);
  const [loadingProject, setLoadingProject] = useState(true);
  
  // Claim state
  const [claiming, setClaiming] = useState(false);
  const [claimForm, setClaimForm] = useState({
    institution: "",
    faculty_lead: "",
    student_team: "",
  });
  
  // Media evidence state
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [mediaLoading, setMediaLoading] = useState(true);
  const [mediaBusy, setMediaBusy] = useState<string | null>(null);
  
  // Discussion thread (Project Messages)
  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [submittingMessage, setSubmittingMessage] = useState(false);
  
  // Schemes state
  const [schemes, setSchemes] = useState<SchemeMatch[]>([]);
  const [runningSchemes, setRunningSchemes] = useState(false);
  const [loadingSchemes, setLoadingSchemes] = useState(false);
  
  // Verification state
  const [otpId, setOtpId] = useState<string | null>(null);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [submittingVerification, setSubmittingVerification] = useState(false);
  
  const [verificationForm, setVerificationForm] = useState({
    otp: "",
    media_asset_id: "",
    latitude: "",
    longitude: "",
    notes: "",
  });

  const role = (session?.user as { role?: string } | undefined)?.role;
  const username = session?.user?.name || "Anonymous";
  const userPhone = (session?.user as { phone?: string } | undefined)?.phone || "";

  const [supportCount, setSupportCount] = useState(0);
  const [supported, setSupported] = useState(false);
  const [togglingSupport, setTogglingSupport] = useState(false);

  // 1. Fetch Challenge Detail
  useEffect(() => {
    let cancelled = false;
    getChallenge(params.id)
      .then((data) => {
        if (!cancelled) {
          setChallenge(data);
          setSupportCount(data.support_count || 0);
          setSupported(data.supported || false);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Failed to load challenge");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  // 2. Fetch Media Evidence
  useEffect(() => {
    let cancelled = false;
    setMediaLoading(true);
    listChallengeMedia(params.id)
      .then((data) => {
        if (!cancelled) setMedia(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setMediaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  // 3. Find and Fetch Associated Project & Schemes
  useEffect(() => {
    if (!challenge) return;
    let cancelled = false;
    setLoadingProject(true);
    
    listProjects()
      .then((projectsList) => {
        const found = projectsList.find((p) => p.challenge_id === challenge.id);
        if (cancelled) return;
        
        if (found) {
          setProject(found);
          
          // If claimed, load schemes list
          setLoadingSchemes(true);
          listSchemeMatches(found.id)
            .then((data) => {
              if (!cancelled) setSchemes(data);
            })
            .catch(() => {})
            .finally(() => {
              if (!cancelled) setLoadingSchemes(false);
            });
            
          // If user has workspace access, load messages
          if (role && (role === "faculty" || role === "student" || role === "admin")) {
            getProjectWorkspace(found.id)
              .then((ws) => {
                if (!cancelled) setMessages(ws.messages);
              })
              .catch(() => {});
          }
        } else {
          setProject(null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingProject(false);
      });

    return () => {
      cancelled = true;
    };
  }, [challenge, role]);

  const canClaim =
    challenge && CLAIMABLE_STATUSES.has(challenge.status) && !project && role && CLAIM_ROLES.has(role);
  const canViewMedia = role && MEDIA_VIEW_ROLES.has(role);
  const canSeeAnalysisDetail = Boolean(role && ANALYSIS_DETAIL_ROLES.has(role));
  const canTranscribe = role && TRANSCRIBE_ROLES.has(role);
  const canVerify = project && project.stage === "verification" && role && VERIFICATION_ROLES.has(role);
  const canComment = project && role && (role === "faculty" || role === "student" || role === "admin");
  const canMatchSchemes = project && role && (role === "faculty" || role === "government" || role === "admin");

  // Claim handler
  async function handleClaim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!challenge) return;
    setClaiming(true);
    try {
      const p = await createProject({
        challenge_id: challenge.id,
        title: `${challenge.title} — Project`,
        institution: claimForm.institution,
        faculty_lead: claimForm.faculty_lead,
        student_team: claimForm.student_team
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      toast.success("Challenge claimed successfully!");
      
      // Update local state
      setProject(p);
      setChallenge((c) => c ? { ...c, status: "claimed" } : null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to claim challenge");
    } finally {
      setClaiming(false);
    }
  }

  // View media handler
  async function handleViewMedia(mediaId: string) {
    setMediaBusy(mediaId);
    try {
      const access = await accessChallengeMedia(params.id, mediaId);
      window.open(access.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to open evidence");
    } finally {
      setMediaBusy(null);
    }
  }

  // Re-run AI analysis for one asset (reviewer-only; used when an earlier
  // attempt failed, e.g. the provider was down or unconfigured).
  async function handleReanalyze(mediaId: string) {
    setMediaBusy(mediaId);
    try {
      const analysis = await analyzeChallengeMedia(params.id, mediaId);
      setMedia((prev) => prev.map((m) => (m.id === mediaId ? { ...m, analysis } : m)));
      toast.success(
        analysis.status === "completed" ? "Analysis complete" : "AI analysis still unavailable",
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not re-run analysis");
    } finally {
      setMediaBusy(null);
    }
  }

  // Transcribe media handler
  async function handleTranscribe(mediaId: string) {
    setMediaBusy(mediaId);
    try {
      const result = await transcribeChallengeMedia(params.id, mediaId);
      toast.success(result.message ?? `Transcription status: ${result.status}`);
      setMedia((prev) =>
        prev.map((m) =>
          m.id === mediaId
            ? { ...m, transcription_status: result.status, transcript: result.transcript }
            : m,
        ),
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to request transcription");
    } finally {
      setMediaBusy(null);
    }
  }

  // Toggle upvote/support handler
  async function handleToggleSupport() {
    if (!challenge) return;
    if (!session) {
      toast.error("Please log in to support this issue");
      return;
    }
    setTogglingSupport(true);
    try {
      if (supported) {
        await unsupportChallenge(challenge.id);
        setSupported(false);
        setSupportCount((prev) => Math.max(0, prev - 1));
        toast.success("Removed support for this issue");
      } else {
        await supportChallenge(challenge.id);
        setSupported(true);
        setSupportCount((prev) => prev + 1);
        toast.success("Supported this issue!");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to toggle support");
    } finally {
      setTogglingSupport(false);
    }
  }

  // Comment submission handler
  async function handlePostComment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!project || !newMessage.trim()) return;
    setSubmittingMessage(true);
    try {
      const msg = await postProjectMessage(project.id, newMessage);
      setMessages((prev) => [...prev, msg]);
      setNewMessage("");
      toast.success("Comment posted successfully");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to post comment");
    } finally {
      setSubmittingMessage(false);
    }
  }

  // Government Scheme Matcher handler
  async function handleRunSchemes() {
    if (!project) return;
    setRunningSchemes(true);
    try {
      const results = await runSchemeMatch(project.id);
      setSchemes(results);
      toast.success(`Matched ${results.length} government schemes!`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to run schemes matching");
    } finally {
      setRunningSchemes(false);
    }
  }

  // Request OTP handler
  async function handleRequestOtp() {
    if (!project) return;
    setRequestingOtp(true);
    try {
      const result = await requestDeploymentOtp(project.id);
      setOtpId(result.otp_id);
      if (result.development_code) {
        setDevOtp(result.development_code);
        setVerificationForm((prev) => ({ ...prev, otp: result.development_code || "" }));
        toast.info(`Development OTP: ${result.development_code}`);
      } else {
        toast.success(`OTP requested. Status: ${result.delivery_status}`);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to request OTP");
    } finally {
      setRequestingOtp(false);
    }
  }

  // Fetch coordinates using Geolocation API
  function handleAutofillCoordinates() {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setVerificationForm((prev) => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        toast.success("Coordinates captured successfully!");
      },
      () => {
        toast.error("Unable to retrieve your location");
      }
    );
  }

  // Submit field verification handler
  async function handleVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!project || !otpId) {
      toast.error("Please request an OTP first");
      return;
    }
    setSubmittingVerification(true);
    try {
      const updatedProject = await verifyDeployment(project.id, {
        otp_id: otpId,
        otp: verificationForm.otp,
        media_asset_id: verificationForm.media_asset_id,
        latitude: parseFloat(verificationForm.latitude),
        longitude: parseFloat(verificationForm.longitude),
        notes: verificationForm.notes || null,
      });
      setProject(updatedProject);
      setChallenge((c) => c ? { ...c, status: "resolved" } : null);
      toast.success("Field resolution verified successfully! Issue is now Resolved.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to verify resolution");
    } finally {
      setSubmittingVerification(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-3xl px-6 py-12 text-sm text-slate-500">Loading details…</div>;
  }
  if (error || !challenge) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-12 text-sm text-red-600">
        {error ?? "Issue not found"}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/challenges" className="text-sm text-slate-500 hover:underline">
        ← Back to issues feed
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-400">{challenge.reference}</span>
        <Badge variant="outline" className="capitalize">
          {statusLabel(challenge.status)}
        </Badge>
        {challenge.analysis.needs_manual_review && (
          <Badge variant="destructive">Needs Review</Badge>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          {challenge.title}
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            onClick={handleToggleSupport}
            disabled={togglingSupport}
            variant={supported ? "default" : "outline"}
            size="sm"
            className="rounded-sm flex items-center gap-1.5 shrink-0"
          >
            👍 {supported ? "Supported" : "Support"} · {supportCount}
          </Button>
          {challenge.can_delete && (
            <DeleteChallengeButton
              challengeId={challenge.id}
              title={challenge.title}
              onDeleted={() => router.push("/challenges")}
            />
          )}
        </div>
      </div>
      <p className="mt-4 whitespace-pre-wrap text-base text-slate-700 leading-relaxed">
        {challenge.description}
      </p>

      {/* Escalation Tracker */}
      <Card className="mt-8 rounded-sm border-slate-200 p-6 shadow-none bg-slate-50/50">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
          Escalation & Resolution Tracker
        </h2>
        <div className="relative flex flex-col gap-6 md:flex-row md:justify-between md:gap-2">
          <TrackerStep
            number={1}
            label="Reported"
            active={true}
            description="Submitted by citizen"
          />
          <TrackerStep
            number={2}
            label="AI Verified"
            active={challenge.status !== "received" && challenge.status !== "rejected"}
            description={
              challenge.analysis.needs_manual_review
                ? "Pending review"
                : "AI / Media Verified"
            }
          />
          <TrackerStep
            number={3}
            label="Claimed"
            active={project !== null}
            description={
              project
                ? `Dept: ${project.institution}`
                : "Awaiting Claim"
            }
          />
          <TrackerStep
            number={4}
            label="Responded"
            active={project !== null && messages.some((m) => m.sender_role === "government" || m.sender_role === "admin" || m.sender_role === "faculty")}
            description={
              project !== null && messages.some((m) => m.sender_role === "government" || m.sender_role === "admin" || m.sender_role === "faculty")
                ? "Official Reply Posted"
                : "Awaiting Response"
            }
          />
          <TrackerStep
            number={5}
            label="Resolved"
            active={challenge.status === "resolved"}
            description={
              challenge.status === "resolved"
                ? "Field Verified"
                : project
                  ? `Stage: ${titleCase(project.stage)}`
                  : "Awaiting Action"
            }
          />
        </div>
      </Card>

      {/* Domain, Location, and Priority details */}
      <Card className="mt-6 rounded-sm border-slate-200 p-5 shadow-none">
        <dl className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
          <Detail label="Category / Domain" value={titleCase(challenge.analysis.domain)} />
          <Detail label="Urgency Score" value={`${challenge.analysis.priority_score} / 100`} />
          <Detail
            label="Locality"
            value={challenge.location.locality}
          />
          <Detail
            label="District"
            value={challenge.location.district}
          />
        </dl>
      </Card>

      {/* Responsible Authority Section */}
      <Card className="mt-6 rounded-sm border-slate-200 p-5 shadow-none">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">Responsible Authority</h2>
        {loadingProject ? (
          <p className="mt-2 text-sm text-slate-500">Checking escalation status…</p>
        ) : project ? (
          <div className="mt-3 text-sm space-y-2">
            <p>
              <span className="font-semibold">Department / Institution:</span> {project.institution}
            </p>
            <p>
              <span className="font-semibold">Responsible Officer:</span> {project.faculty_lead}
            </p>
            <p>
              <span className="font-semibold">Resolution Stage:</span>{" "}
              <span className="capitalize px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                {titleCase(project.stage)}
              </span>
            </p>
            {project.deployment_verified ? (
              <div className="flex items-center gap-1.5 text-green-600 font-medium mt-2">
                <Check className="h-4 w-4" /> Resolution Verified by Field Panchayat Official.
              </div>
            ) : (
              <p className="text-amber-600 font-medium mt-2">
                ⚠️ Resolution works are in progress. Awaiting final field verification.
              </p>
            )}
            <div className="mt-3 pt-3 border-t text-xs text-slate-500 space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-slate-700">
                <span>Escalation Status:</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                <span>Authority Identified: Mapped to regional department</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span>External Notification: Unavailable (SMS/Social integration requires external API credentials)</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-sm text-slate-600">
              This issue has been cataloged and is available to regional authorities for claiming.
            </p>
            <div className="mt-3 pt-3 border-t text-xs text-slate-500 space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-slate-700">
                <span>Escalation Status:</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                <span>Authority Identified: Mapped to district division</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-400" />
                <span>Escalation Dispatch: Awaiting claim by department officer</span>
              </div>
            </div>
            {canClaim ? (
              <div className="mt-4 border-t pt-4">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">
                  Claim Issue (Authorities & Department Representatives Only)
                </h3>
                <form onSubmit={handleClaim} className="space-y-3">
                  <Input
                    placeholder="Institution / Department Name (e.g. Municipal Board)"
                    value={claimForm.institution}
                    onChange={(e) => setClaimForm((p) => ({ ...p, institution: e.target.value }))}
                    minLength={2}
                    required
                    disabled={claiming}
                    className="rounded-sm"
                  />
                  <Input
                    placeholder="Responsible Official Name"
                    value={claimForm.faculty_lead}
                    onChange={(e) => setClaimForm((p) => ({ ...p, faculty_lead: e.target.value }))}
                    minLength={2}
                    required
                    disabled={claiming}
                    className="rounded-sm"
                  />
                  <Input
                    placeholder="Assigned Officers / Staff (comma-separated)"
                    value={claimForm.student_team}
                    onChange={(e) => setClaimForm((p) => ({ ...p, student_team: e.target.value }))}
                    required
                    disabled={claiming}
                    className="rounded-sm"
                  />
                  <Button
                    type="submit"
                    disabled={claiming}
                    className="rounded-sm bg-black text-white hover:bg-slate-800"
                  >
                    {claiming ? "Claiming…" : "Claim Responsibility"}
                  </Button>
                </form>
              </div>
            ) : (
              <p className="text-xs text-slate-500 mt-2">
                Only authenticated regional authorities and official representatives can claim issues.
              </p>
            )}
          </div>
        )}
      </Card>

      {/* Evidence Section */}
      <Card className="mt-6 rounded-sm border-slate-200 p-5 shadow-none">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">Evidence & Media Verification</h2>
        {mediaLoading && <p className="mt-2 text-sm text-slate-500">Loading evidence…</p>}
        {!mediaLoading && media.length === 0 && (
          <p className="mt-2 text-sm text-slate-500">No media evidence submitted with this report.</p>
        )}
        {!mediaLoading && media.length > 0 && (
          <ul className="mt-3 space-y-3">
            {media.map((m) => (
              <li
                key={m.id}
                className="rounded-sm border border-slate-200 p-3 text-sm bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-slate-800">{m.original_filename ?? m.id}</span>
                  <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                    <span>Type: {titleCase(m.media_type)}</span>
                    <span>•</span>
                    <span className="font-medium">
                      Authenticity Status:{" "}
                      <span
                        className={`capitalize font-semibold ${
                          m.authenticity_status === "verified"
                            ? "text-green-600"
                            : m.authenticity_status === "suspicious"
                              ? "text-red-600"
                              : "text-amber-600"
                        }`}
                      >
                        {m.authenticity_status}
                      </span>
                    </span>
                  </div>
                  {m.transcript && (
                    <div className="mt-2 rounded bg-slate-50 p-2 text-xs text-slate-700 italic">
                      "{m.transcript}"
                    </div>
                  )}
                </div>
                {canViewMedia && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-sm"
                      disabled={mediaBusy === m.id}
                      onClick={() => handleViewMedia(m.id)}
                    >
                      View Link
                    </Button>
                    {m.media_type === "audio" && canTranscribe && !m.transcript && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-sm"
                        disabled={mediaBusy === m.id}
                        onClick={() => handleTranscribe(m.id)}
                      >
                        Transcribe
                      </Button>
                    )}
                  </div>
                )}
                </div>
                {m.media_type === "image" && (
                  <div className="mt-3">
                    <AiMediaAnalysis
                      analysis={m.analysis}
                      detailed={canSeeAnalysisDetail}
                      onRetry={
                        canSeeAnalysisDetail ? () => handleReanalyze(m.id) : undefined
                      }
                      retrying={mediaBusy === m.id}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Panchayat Field Verification Module */}
      {canVerify && (
        <Card className="mt-6 rounded-sm border-slate-200 p-6 shadow-none border-amber-300 bg-amber-50/10">
          <div className="flex items-center gap-2 mb-2">
            <Navigation className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-semibold text-slate-900">Panchayat Field Verification</h2>
          </div>
          <p className="text-sm text-slate-600 mb-4">
            Verify the resolution in the field. This action requires matching GPS coordinates and OTP confirmation.
          </p>

          {!otpId ? (
            <div className="space-y-2">
              <Button
                type="button"
                onClick={handleRequestOtp}
                disabled={requestingOtp}
                className="rounded-sm bg-amber-600 hover:bg-amber-700 text-white"
              >
                {requestingOtp ? "Requesting OTP..." : "Request Verification OTP"}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              {devOtp && (
                <div className="rounded border border-blue-200 bg-blue-50 p-3 text-xs text-blue-700 flex items-center gap-2">
                  <Key className="h-4 w-4" />
                  <span>Dev Mode OTP generated: <strong className="text-sm font-bold">{devOtp}</strong> (Autofilled below)</span>
                </div>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">OTP Code</label>
                  <Input
                    placeholder="Enter 6-digit OTP"
                    value={verificationForm.otp}
                    onChange={(e) => setVerificationForm((p) => ({ ...p, otp: e.target.value }))}
                    required
                    disabled={submittingVerification}
                    className="rounded-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Verification Photo</label>
                  <select
                    value={verificationForm.media_asset_id}
                    onChange={(e) => setVerificationForm((p) => ({ ...p, media_asset_id: e.target.value }))}
                    required
                    disabled={submittingVerification}
                    className="flex h-10 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Select verification photo...</option>
                    {media.filter((m) => m.media_type === "image").map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.original_filename ?? m.id} ({m.authenticity_status})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Latitude</label>
                  <Input
                    placeholder="e.g. 28.7041"
                    value={verificationForm.latitude}
                    onChange={(e) => setVerificationForm((p) => ({ ...p, latitude: e.target.value }))}
                    required
                    disabled={submittingVerification}
                    className="rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Longitude</label>
                  <Input
                    placeholder="e.g. 77.1025"
                    value={verificationForm.longitude}
                    onChange={(e) => setVerificationForm((p) => ({ ...p, longitude: e.target.value }))}
                    required
                    disabled={submittingVerification}
                    className="rounded-sm"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAutofillCoordinates}
                  className="rounded-sm flex items-center justify-center gap-1.5"
                >
                  <Navigation className="h-4 w-4" /> Capture GPS
                </Button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Resolution Notes</label>
                <Textarea
                  placeholder="Provide details on the field verification and resolved status..."
                  value={verificationForm.notes}
                  onChange={(e) => setVerificationForm((p) => ({ ...p, notes: e.target.value }))}
                  rows={3}
                  disabled={submittingVerification}
                  className="rounded-sm"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={submittingVerification}
                  className="rounded-sm bg-amber-600 hover:bg-amber-700 text-white"
                >
                  {submittingVerification ? "Verifying..." : "Submit Field Resolution"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setOtpId(null)}
                  disabled={submittingVerification}
                  className="rounded-sm text-slate-500"
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {/* Government Scheme Recommendations */}
      {project && (
        <Card className="mt-6 rounded-sm border-slate-200 p-5 shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3 mb-3">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 flex items-center gap-1.5">
              <Award className="h-5 w-5 text-indigo-600" /> Government Schemes Assistance
            </h2>
            {canMatchSchemes && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleRunSchemes}
                disabled={runningSchemes}
                className="rounded-sm text-xs"
              >
                {runningSchemes ? "Matching..." : "Run Matcher API"}
              </Button>
            )}
          </div>

          {loadingSchemes ? (
            <p className="text-sm text-slate-500">Checking eligible schemes...</p>
          ) : schemes.length === 0 ? (
            <p className="text-sm text-slate-500">No matching schemes identified yet for this issue type.</p>
          ) : (
            <div className="space-y-3">
              {schemes.map((s) => (
                <div key={s.id} className="p-3 border rounded-sm bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-slate-900">{s.scheme_name}</h3>
                    <Badge className="bg-indigo-100 text-indigo-800 border-none font-semibold">
                      Match: {s.match_score}%
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{s.ministry}</p>
                  <p className="text-sm text-slate-700 mt-2 bg-white border p-2 rounded-sm leading-relaxed">
                    {s.rationale}
                  </p>
                  {s.source_url && (
                    <a
                      href={s.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-indigo-600 font-medium hover:underline mt-2 inline-block"
                    >
                      Official Scheme Portal →
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Community Discussion (Comments) */}
      {project && (
        <Card className="mt-6 rounded-sm border-slate-200 p-5 shadow-none">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 flex items-center gap-1.5 mb-3 border-b pb-3">
            <MessageSquare className="h-5 w-5 text-indigo-600" /> Community Discussion
          </h2>

          {!canComment ? (
            <p className="text-sm text-slate-500 bg-slate-50 p-4 rounded-sm border">
              🔒 Discussion thread is restricted to assigned department officials, staff, and platform administrators.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="max-h-60 overflow-y-auto space-y-3 pr-2">
                {messages.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">No discussion messages yet. Start the thread!</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="p-3 rounded-sm border bg-slate-50/50">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-700">{m.sender_name || "Anonymous"}</span>
                          {m.sender_role && (
                            <Badge
                              className={`text-[9px] font-semibold tracking-wider uppercase rounded-sm px-1.5 py-0 border-none ${
                                m.sender_role === "government" || m.sender_role === "admin"
                                  ? "bg-indigo-600 text-white"
                                  : m.sender_role === "panchayat"
                                    ? "bg-amber-600 text-white"
                                    : m.sender_role === "faculty"
                                      ? "bg-blue-600 text-white"
                                      : "bg-slate-500 text-white"
                              }`}
                            >
                              {m.sender_role === "government" || m.sender_role === "admin"
                                ? "Official Authority"
                                : m.sender_role === "panchayat"
                                  ? "Panchayat Official"
                                  : m.sender_role === "faculty"
                                    ? "Resolving Officer"
                                    : m.sender_role === "student"
                                      ? "Resolving Team"
                                      : m.sender_role}
                            </Badge>
                          )}
                        </div>
                        <span>{formatDate(m.created_at)}</span>
                      </div>
                      <p className="text-sm text-slate-800 mt-1">{m.body}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handlePostComment} className="mt-4 space-y-2 border-t pt-4">
                <Textarea
                  placeholder="Post an official reply or comment..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  rows={2}
                  required
                  disabled={submittingMessage}
                  className="rounded-sm"
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={submittingMessage || !newMessage.trim()}
                    className="rounded-sm bg-black text-white"
                  >
                    {submittingMessage ? "Posting..." : "Add Comment"}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function TrackerStep({
  number,
  label,
  active,
  description,
}: {
  number: number;
  label: string;
  active: boolean;
  description: string;
}) {
  return (
    <div className="flex md:flex-col items-start md:items-center gap-3 md:gap-2 flex-1">
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold border transition ${
          active
            ? "bg-black border-black text-white"
            : "bg-white border-slate-200 text-slate-400"
        }`}
      >
        {active && number < 4 ? <Check className="h-4 w-4" /> : number}
      </div>
      <div className="md:text-center">
        <div className={`text-sm font-semibold ${active ? "text-slate-900" : "text-slate-400"}`}>
          {label}
        </div>
        <div className="text-xs text-slate-500 mt-0.5">{description}</div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  );
}
