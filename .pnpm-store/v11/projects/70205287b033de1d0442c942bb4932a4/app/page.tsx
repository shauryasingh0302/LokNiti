'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api/v1';

const demoProjects = [
  { title: 'Solar Water Purifier', place: 'Dumka · Water', team: 'BIT Mesra · Team Jal', progress: 76, stage: 'Field pilot', tone: 'green' },
  { title: 'Smart Irrigation System', place: 'Ranchi · Agriculture', team: 'IIT (ISM) · Team Neer', progress: 52, stage: 'Prototype', tone: 'orange' },
  { title: 'Accessible School Ramp', place: 'Khunti · Accessibility', team: 'NIT Jamshedpur · Team Samaan', progress: 34, stage: 'Design', tone: 'blue' },
];

type Scorecard = { challenges_reported: number; verified_solutions: number; active_student_teams: number; funds_pledged: number };
type ApiProject = { id: string; challenge_id: string; title: string; institution: string; faculty_lead: string; student_team: string[]; academic_credits: number; requested_budget: number; stage: string; milestones: { verified: boolean }[] };
type ApiChallenge = { id: string; reference: string; title: string; description: string; status: string; created_at: string; location: { district: string; locality: string }; analysis: { domain: string; priority_score: number } };
type View = 'overview' | 'challenges' | 'projects' | 'marketplace' | 'community' | 'impact';
type AuthUser = { id: string; email?: string; full_name: string; role: string };
type ReviewQueueItem = { challenge: ApiChallenge; reason?: string; review_status: string };
type Workspace = { project: ApiProject; tasks: {id:string;title:string;assignee?:string;status:string}[]; credits: {id:string;student_name:string;credits:number;nep_level:string;abc_reference?:string}[]; messages: {id:string;sender_name:string;body:string;created_at:string}[]; prior_art_searches: {id:string;query:string;provider_status:string;patent_search_url:string;results:{title:string;year?:number;url:string}[]}[] };
type Partner = {id:string;name:string;sector:string;capabilities:string[];contribution_types:string[];districts:string[];verified:boolean};
type IndustryOffer = {id:string;partner_name:string;project_id:string;offer_type:string;title:string;details:string;amount:number;mentorship_hours:number;status:string};
type SchemeMatch = {id:string;scheme_name:string;ministry:string;match_score:number;rationale:string;source_url:string};
type AppNotification = {id:string;title:string;body:string;read:boolean;delivery_status:string;created_at:string};
type GovernmentData = {challenges_reported:number;verified_solutions:number;active_projects:number;pending_reviews:number;pending_verifications:number;pledged_amount:number;paid_amount:number;released_tranches:number;challenges_by_district:Record<string,number>;funding_by_status:Record<string,number>};

export default function Home() {
  const [activeView, setActiveView] = useState<View>('overview');
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authRole, setAuthRole] = useState('citizen');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [coordinates, setCoordinates] = useState<{latitude: number; longitude: number} | null>(null);
  const [locating, setLocating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');
  const [district, setDistrict] = useState('Ranchi');
  const [locality, setLocality] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [scorecard, setScorecard] = useState<Scorecard>({ challenges_reported: 0, verified_solutions: 0, active_student_teams: 0, funds_pledged: 0 });
  const [apiProjects, setApiProjects] = useState<ApiProject[]>([]);
  const [challenges, setChallenges] = useState<ApiChallenge[]>([]);
  const [reviewQueue, setReviewQueue] = useState<ReviewQueueItem[]>([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimChallengeId, setClaimChallengeId] = useState('');
  const [claimTitle, setClaimTitle] = useState('');
  const [claimInstitution, setClaimInstitution] = useState('');
  const [claimStudents, setClaimStudents] = useState('');
  const [claimCredits, setClaimCredits] = useState(4);
  const [claimBudget, setClaimBudget] = useState(0);
  const [academicLoading, setAcademicLoading] = useState(false);
  const [academicError, setAcademicError] = useState('');
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [industryOffers, setIndustryOffers] = useState<IndustryOffer[]>([]);
  const [schemeMatches, setSchemeMatches] = useState<Record<string, SchemeMatch[]>>({});
  const [notifications, setNotifications] = useState<AppNotification[] | null>(null);
  const [governmentData, setGovernmentData] = useState<GovernmentData | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const [scoreResponse, projectResponse, challengeResponse, partnerResponse, offerResponse] = await Promise.all([
        fetch(`${API_URL}/dashboard/public-scorecard`, { cache: 'no-store' }),
        fetch(`${API_URL}/projects`, { cache: 'no-store' }),
        fetch(`${API_URL}/challenges`, { cache: 'no-store' }),
        fetch(`${API_URL}/marketplace/partners`, { cache: 'no-store' }),
        fetch(`${API_URL}/marketplace/offers`, { cache: 'no-store' }),
      ]);
      if (!scoreResponse.ok || !projectResponse.ok || !challengeResponse.ok || !partnerResponse.ok || !offerResponse.ok) throw new Error();
      setScorecard(await scoreResponse.json());
      setApiProjects(await projectResponse.json());
      setChallenges(await challengeResponse.json());
      setPartners(await partnerResponse.json());
      setIndustryOffers(await offerResponse.json());
      setApiOnline(true);
    } catch {
      setApiOnline(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const token = localStorage.getItem('lokniti_access_token');
    if (token) fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then(setAuthUser).catch(() => localStorage.removeItem('lokniti_access_token'));
  }, [loadDashboard]);

  async function submitAuth(event: FormEvent) {
    event.preventDefault(); setAuthLoading(true); setAuthError('');
    try {
      const response = await fetch(`${API_URL}/auth/${authMode}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authMode === 'signup'
          ? { email: authEmail, password: authPassword, full_name: authName, role: authRole }
          : { email: authEmail, password: authPassword }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || 'Authentication failed');
      if (payload.access_token) {
        localStorage.setItem('lokniti_access_token', payload.access_token);
        setAuthUser(payload.user); setAuthOpen(false);
      } else {
        setAuthError('Account created. Confirm your email, then sign in. Elevated roles require administrator approval.'); setAuthMode('signin');
      }
    } catch (caught) { setAuthError(caught instanceof Error ? caught.message : 'Authentication failed'); }
    finally { setAuthLoading(false); }
  }

  function signOut() { localStorage.removeItem('lokniti_access_token'); setAuthUser(null); }

  async function loadReviewQueue() {
    const token = localStorage.getItem('lokniti_access_token');
    if (!token) { setAuthOpen(true); return; }
    setReviewLoading(true); setReviewError('');
    try {
      const response = await fetch(`${API_URL}/challenges/review-queue`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || 'Could not load review queue');
      setReviewQueue(payload);
    } catch (caught) { setReviewError(caught instanceof Error ? caught.message : 'Could not load review queue'); }
    finally { setReviewLoading(false); }
  }

  async function decideReview(challengeId: string, decision: 'approve' | 'reject') {
    const token = localStorage.getItem('lokniti_access_token');
    const notes = window.prompt(decision === 'approve' ? 'Approval notes' : 'Reason for rejection');
    if (!token || !notes || notes.trim().length < 3) return;
    setReviewLoading(true); setReviewError('');
    try {
      const response = await fetch(`${API_URL}/challenges/${challengeId}/review`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ decision, notes: notes.trim() }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || 'Review could not be saved');
      await Promise.all([loadReviewQueue(), loadDashboard()]);
    } catch (caught) { setReviewError(caught instanceof Error ? caught.message : 'Review could not be saved'); }
    finally { setReviewLoading(false); }
  }

  async function claimChallenge(event: FormEvent) {
    event.preventDefault(); const token = localStorage.getItem('lokniti_access_token');
    if (!token) { setAuthOpen(true); return; }
    const team = claimStudents.split(',').map((name) => name.trim()).filter(Boolean);
    if (!claimChallengeId || team.length === 0) { setAcademicError('Select a challenge and enter at least one student.'); return; }
    setAcademicLoading(true); setAcademicError('');
    try {
      const response = await fetch(`${API_URL}/projects`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ challenge_id: claimChallengeId, title: claimTitle, institution: claimInstitution, faculty_lead: authUser?.full_name || 'Faculty lead', student_team: team, academic_credits: claimCredits, requested_budget: claimBudget }) });
      const payload = await response.json(); if (!response.ok) throw new Error(payload.detail || 'Challenge could not be claimed');
      setClaimOpen(false); setClaimChallengeId(''); setClaimStudents(''); await loadDashboard(); await openWorkspace(payload.id);
    } catch (caught) { setAcademicError(caught instanceof Error ? caught.message : 'Challenge could not be claimed'); }
    finally { setAcademicLoading(false); }
  }

  async function openWorkspace(projectId: string) {
    const token = localStorage.getItem('lokniti_access_token'); if (!token) { setAuthOpen(true); return; }
    setAcademicLoading(true); setAcademicError('');
    try { const response = await fetch(`${API_URL}/projects/${projectId}/workspace`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }); const payload = await response.json(); if (!response.ok) throw new Error(payload.detail || 'Workspace is not available'); setWorkspace(payload); }
    catch (caught) { setAcademicError(caught instanceof Error ? caught.message : 'Workspace is not available'); }
    finally { setAcademicLoading(false); }
  }

  async function workspaceAction(path: string, method: 'POST' | 'PATCH', body?: object) {
    if (!workspace) return; const token = localStorage.getItem('lokniti_access_token'); if (!token) return;
    setAcademicLoading(true); setAcademicError('');
    try { const response = await fetch(`${API_URL}/projects/${workspace.project.id}/${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined }); const payload = await response.json(); if (!response.ok) throw new Error(payload.detail || 'Workspace update failed'); await openWorkspace(workspace.project.id); }
    catch (caught) { setAcademicError(caught instanceof Error ? caught.message : 'Workspace update failed'); }
    finally { setAcademicLoading(false); }
  }

  async function addTask() { const title = window.prompt('Task title'); if (title?.trim()) await workspaceAction('tasks', 'POST', { title: title.trim() }); }
  async function addMessage() { const body = window.prompt('Message to the project team'); if (body?.trim()) await workspaceAction('messages', 'POST', { body: body.trim() }); }
  async function mapCredit() { const student_name = window.prompt('Student name'); if (student_name?.trim()) await workspaceAction('credits', 'POST', { student_name: student_name.trim(), credits: workspace?.project.academic_credits || 4, learning_hours: (workspace?.project.academic_credits || 4) * 30, nep_level: '6' }); }
  async function searchPriorArt() {
    if (!workspace) return; const query = window.prompt('Describe the proposed technology'); const token = localStorage.getItem('lokniti_access_token'); if (!query?.trim() || !token) return;
    setAcademicLoading(true); setAcademicError('');
    try { const response = await fetch(`${API_URL}/projects/${workspace.project.id}/prior-art?query=${encodeURIComponent(query.trim())}`, { headers: { Authorization: `Bearer ${token}` } }); const payload = await response.json(); if (!response.ok) throw new Error(payload.detail || 'Search failed'); await openWorkspace(workspace.project.id); }
    catch (caught) { setAcademicError(caught instanceof Error ? caught.message : 'Search failed'); } finally { setAcademicLoading(false); }
  }

  async function registerIndustryPartner() {
    const token = localStorage.getItem('lokniti_access_token'); if (!token) { setAuthOpen(true); return; }
    const name = window.prompt('Organisation name'); const sector = window.prompt('Industry sector');
    if (!name?.trim() || !sector?.trim()) return;
    const capabilities = (window.prompt('Capabilities, separated by commas') || '').split(',').map((item) => item.trim()).filter(Boolean);
    setAcademicLoading(true); setAcademicError('');
    try { const response = await fetch(`${API_URL}/marketplace/partners`, { method:'POST', headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`}, body:JSON.stringify({name:name.trim(),sector:sector.trim(),capabilities,contribution_types:['mentorship','lab_access','funding'],districts:[]}) }); const payload=await response.json(); if(!response.ok)throw new Error(payload.detail||'Partner registration failed'); await loadDashboard(); }
    catch(caught){setAcademicError(caught instanceof Error?caught.message:'Partner registration failed')} finally{setAcademicLoading(false)}
  }

  async function createIndustryOffer(partnerId: string) {
    const token=localStorage.getItem('lokniti_access_token'); if(!token){setAuthOpen(true);return} const projectId=window.prompt('Paste the target project ID',apiProjects[0]?.id||''); const title=window.prompt('Offer title'); if(!projectId||!title?.trim())return;
    const details=window.prompt('Describe mentorship, lab access, equipment or co-development support')||title;
    setAcademicLoading(true);setAcademicError(''); try{const response=await fetch(`${API_URL}/marketplace/partners/${partnerId}/offers`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({project_id:projectId,offer_type:'co_development',title:title.trim(),details,amount:0,mentorship_hours:0})});const payload=await response.json();if(!response.ok)throw new Error(payload.detail||'Offer failed');await loadDashboard()}catch(caught){setAcademicError(caught instanceof Error?caught.message:'Offer failed')}finally{setAcademicLoading(false)}
  }

  async function pledgeProject(projectId: string) {
    const token=localStorage.getItem('lokniti_access_token');if(!token){setAuthOpen(true);return}const amount=Number(window.prompt('Pledge amount in INR'));if(!amount)return;const create_payment_link=window.confirm('Create a Razorpay payment link when credentials are configured?');
    setAcademicLoading(true);setAcademicError('');try{const response=await fetch(`${API_URL}/funding/projects/${projectId}/pledges`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({amount,pledger_name:authUser?.full_name||'Industry partner',pledger_email:authUser?.email,create_payment_link})});const payload=await response.json();if(!response.ok)throw new Error(payload.detail||'Pledge failed');setAcademicError(payload.status==='awaiting_payment_configuration'?'Pledge saved. Add Razorpay credentials later to issue its payment link.':'Pledge recorded successfully.');await loadDashboard()}catch(caught){setAcademicError(caught instanceof Error?caught.message:'Pledge failed')}finally{setAcademicLoading(false)}
  }

  async function matchProjectSchemes(projectId: string) {
    const token=localStorage.getItem('lokniti_access_token');if(!token){setAuthOpen(true);return}setAcademicLoading(true);setAcademicError('');try{const response=await fetch(`${API_URL}/funding/projects/${projectId}/scheme-matches`,{method:'POST',headers:{Authorization:`Bearer ${token}`}});const payload=await response.json();if(!response.ok)throw new Error(payload.detail||'Scheme matching failed');setSchemeMatches((current)=>({...current,[projectId]:payload}))}catch(caught){setAcademicError(caught instanceof Error?caught.message:'Scheme matching failed')}finally{setAcademicLoading(false)}
  }

  async function loadNotifications() {
    const token=localStorage.getItem('lokniti_access_token');if(!token){setAuthOpen(true);return}setAcademicError('');try{const response=await fetch(`${API_URL}/governance/notifications`,{headers:{Authorization:`Bearer ${token}`}});const payload=await response.json();if(!response.ok)throw new Error(payload.detail||'Notifications unavailable');setNotifications(payload)}catch(caught){setAcademicError(caught instanceof Error?caught.message:'Notifications unavailable')}
  }

  async function markNotificationRead(id:string){const token=localStorage.getItem('lokniti_access_token');if(!token)return;await fetch(`${API_URL}/governance/notifications/${id}/read`,{method:'POST',headers:{Authorization:`Bearer ${token}`}});await loadNotifications()}

  async function loadGovernmentData(){const token=localStorage.getItem('lokniti_access_token');if(!token){setAuthOpen(true);return}setAcademicLoading(true);setAcademicError('');try{const response=await fetch(`${API_URL}/dashboard/government`,{headers:{Authorization:`Bearer ${token}`},cache:'no-store'});const payload=await response.json();if(!response.ok)throw new Error(payload.detail||'Government dashboard unavailable');setGovernmentData(payload)}catch(caught){setAcademicError(caught instanceof Error?caught.message:'Government dashboard unavailable')}finally{setAcademicLoading(false)}}

  async function prepareIncubation(projectId?:string){const project=workspace?.project||apiProjects.find((item)=>item.id===projectId);if(!project)return;const token=localStorage.getItem('lokniti_access_token');if(!token)return;const summary=window.prompt('Executive summary for the incubator');if(!summary||summary.trim().length<20)return;const venture_name=window.prompt('Proposed venture name',project.title)||project.title;const readiness_level=Number(window.prompt('Technology readiness level (1–9)','5'));const submit=window.confirm('Submit this package to the incubation pipeline now?');setAcademicLoading(true);setAcademicError('');try{const response=await fetch(`${API_URL}/governance/projects/${project.id}/incubation`,{method:'PUT',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({venture_name,executive_summary:summary.trim(),readiness_level,intellectual_property_status:'Prior-art search completed',funding_required:project.requested_budget,target_incubator:null,submit})});const payload=await response.json();if(!response.ok)throw new Error(payload.detail||'Incubation handoff failed');setAcademicError(`Incubation package ${payload.status}.`)}catch(caught){setAcademicError(caught instanceof Error?caught.message:'Incubation handoff failed')}finally{setAcademicLoading(false)}}

  async function verifyInField(projectId:string){const token=localStorage.getItem('lokniti_access_token');if(!token){setAuthOpen(true);return}if(!navigator.geolocation){setAcademicError('GPS is required for field verification.');return}const media_asset_id=window.prompt('Verification photo media asset ID');if(!media_asset_id)return;setAcademicLoading(true);setAcademicError('');try{const otpResponse=await fetch(`${API_URL}/projects/${projectId}/deployment/otp`,{method:'POST',headers:{Authorization:`Bearer ${token}`}});const otpPayload=await otpResponse.json();if(!otpResponse.ok)throw new Error(otpPayload.detail||'OTP request failed');const otp=window.prompt('Enter the 6-digit verification code',otpPayload.development_code||'');if(!otp)return;const position=await new Promise<GeolocationPosition>((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:12000}));const response=await fetch(`${API_URL}/projects/${projectId}/deployment/verify`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({otp_id:otpPayload.otp_id,otp,media_asset_id,latitude:position.coords.latitude,longitude:position.coords.longitude,notes:'Verified through LokNiti field workflow'})});const payload=await response.json();if(!response.ok)throw new Error(payload.detail||'Field verification failed');setAcademicError('Deployment verified successfully.');await loadDashboard()}catch(caught){setAcademicError(caught instanceof Error?caught.message:'Field verification failed')}finally{setAcademicLoading(false)}}

  async function toggleRecording() {
    setError('');
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Audio recording is not supported in this browser. You can attach an audio file instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, preferred ? { mimeType: preferred } : undefined);
      recordingChunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) recordingChunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        const extension = mime.includes('mp4') ? 'm4a' : 'webm';
        const blob = new Blob(recordingChunksRef.current, { type: mime });
        if (blob.size) setAttachments((current) => [...current, new File([blob], `voice-report-${Date.now()}.${extension}`, { type: mime })].slice(0, 8));
        stream.getTracks().forEach((track) => track.stop());
        recordingStreamRef.current = null;
      };
      recorderRef.current = recorder;
      recordingStreamRef.current = stream;
      recorder.start();
      setRecording(true);
    } catch {
      setError('Microphone permission was not granted. Allow access or attach an audio file.');
    }
  }

  function chooseFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    const tooLarge = selected.find((file) => file.size > 25 * 1024 * 1024);
    if (tooLarge) setError(`${tooLarge.name} is larger than 25 MB.`);
    else setAttachments((current) => [...current, ...selected].slice(0, 8));
    event.target.value = '';
  }

  function useMyLocation() {
    setError(''); setLocating(true);
    if (!navigator.geolocation) { setError('Location is not supported in this browser.'); setLocating(false); return; }
    navigator.geolocation.getCurrentPosition(
      (position) => { setCoordinates({ latitude: position.coords.latitude, longitude: position.coords.longitude }); setLocating(false); },
      () => { setError('Location permission was not granted. You can still enter the locality manually.'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  const projects = apiProjects.length ? apiProjects.slice(0, 3).map((project, index) => {
    const verified = project.milestones.filter((item) => item.verified).length;
    return {
      id: project.id,
      title: project.title,
      place: project.stage.replaceAll('_', ' '),
      team: `${project.institution} · ${project.student_team.length} students`,
      progress: project.milestones.length ? Math.round((verified / project.milestones.length) * 100) : 0,
      stage: project.stage.replaceAll('_', ' '),
      tone: ['green', 'orange', 'blue'][index % 3],
    };
  }) : demoProjects.map((project) => ({ ...project, id: '' }));

  async function submitChallenge(event: FormEvent) {
    event.preventDefault();
    setError('');
    if ((description.trim().length < 10 && !attachments.some((file) => file.type.startsWith('audio/'))) || locality.trim().length < 2) {
      setError('Please describe the issue (or record it) and enter your locality.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: description.trim().slice(0, 90) || 'Voice challenge report',
          description: description.trim() || 'Citizen submitted this challenge as a voice recording.',
          language: 'hi',
          location: { district, locality: locality.trim(), ...coordinates },
          media_urls: [],
        }),
      });
      if (!response.ok) throw new Error();
      const challenge = await response.json();
      for (let index = 0; index < attachments.length; index += 1) {
        setUploadProgress(`Uploading evidence ${index + 1} of ${attachments.length}…`);
        const form = new FormData();
        form.append('file', attachments[index]);
        const uploadResponse = await fetch(`${API_URL}/challenges/${challenge.id}/media`, { method: 'POST', body: form });
        const media = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(media.detail || `Could not upload ${attachments[index].name}`);
        if (media.media_type === 'audio') {
          await fetch(`${API_URL}/challenges/${challenge.id}/media/${media.id}/transcribe`, { method: 'POST' });
        }
      }
      setReference(challenge.reference);
      setSubmitted(true);
      setDescription('');
      setAttachments([]); setCoordinates(null); setUploadProgress('');
      await loadDashboard();
    } catch (caught) {
      setError(caught instanceof Error && caught.message ? caught.message : 'Backend not reachable. Start FastAPI on port 8000 and try again.');
      setApiOnline(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">ल</span><span>LokNiti<small>जन से समाधान तक</small></span></div>
        <nav aria-label="Main navigation">
          <button className={`nav-item ${activeView === 'overview' ? 'active' : ''}`} onClick={() => setActiveView('overview')}><span>⌂</span> Overview</button>
          <button className={`nav-item ${activeView === 'challenges' ? 'active' : ''}`} onClick={() => setActiveView('challenges')}><span>◎</span> Challenges <b>{scorecard.challenges_reported}</b></button>
          <button className={`nav-item ${activeView === 'projects' ? 'active' : ''}`} onClick={() => setActiveView('projects')}><span>♢</span> Projects</button>
          <button className={`nav-item ${activeView === 'marketplace' ? 'active' : ''}`} onClick={() => setActiveView('marketplace')}><span>₹</span> Marketplace</button>
          <button className={`nav-item ${activeView === 'community' ? 'active' : ''}`} onClick={() => setActiveView('community')}><span>◫</span> Community</button>
          <button className={`nav-item ${activeView === 'impact' ? 'active' : ''}`} onClick={() => setActiveView('impact')}><span>▥</span> Impact</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card"><span>✦</span><strong>Need support?</strong><p>Our team can guide you.</p><button onClick={() => setReportOpen(true)}>Get help</button></div>
          <button className="profile" onClick={() => authUser ? signOut() : setAuthOpen(true)}><span>{authUser ? authUser.full_name.slice(0, 2).toUpperCase() : 'IN'}</span><span>{authUser ? authUser.full_name : 'Sign in'}<small>{authUser ? `${authUser.role} · Sign out` : 'Choose your LokNiti role'}</small></span><b>⋮</b></button>
        </div>
      </aside>
      <section className="workspace">
        <header className="topbar">
          <div><span className="eyebrow">JHARKHAND IMPACT NETWORK</span><h1>Namaste, Arjun <span>👋</span></h1><span className={`api-status ${apiOnline ? 'online' : apiOnline === false ? 'offline' : ''}`}><i />{apiOnline ? 'Backend connected' : apiOnline === false ? 'Backend offline' : 'Connecting…'}</span></div>
          <div className="top-actions"><button className="icon-button" aria-label="Notifications" onClick={loadNotifications}>♧{notifications?.some((item)=>!item.read)&&<i />}</button>{!authUser && <button className="secondary-action" onClick={() => setAuthOpen(true)}>Sign in</button>}<button className="report-button" onClick={() => setReportOpen(true)}><span>＋</span> Report an issue</button></div>
        </header>
        {activeView === 'overview' ? <>
        <div className="hero">
          <div><span className="live-pill"><i /> LIVE IMPACT</span><h2>Small ideas.<br/><em>Real change.</em></h2><p>Citizens, universities, and industry working together to solve Jharkhand&apos;s most pressing local challenges.</p><div className="hero-actions"><button onClick={() => setReportOpen(true)}>Raise a challenge <span>→</span></button><a href="#projects">Explore projects <span>↗</span></a></div></div>
          <div className="impact-visual" aria-label="Impact network illustration"><span className="sun"/><span className="hill one"/><span className="hill two"/><span className="house h1">⌂</span><span className="house h2">⌂</span><span className="person p1">●</span><span className="person p2">●</span><span className="plant">⌇</span><span className="river"/></div>
        </div>
        <section className="stats" aria-label="Impact at a glance">
          <article><span className="stat-icon green">◉</span><div><strong>{scorecard.challenges_reported.toLocaleString('en-IN')}</strong><small>Challenges reported</small></div><b>LIVE</b></article>
          <article><span className="stat-icon orange">✓</span><div><strong>{scorecard.verified_solutions.toLocaleString('en-IN')}</strong><small>Verified solutions</small></div><b>LIVE</b></article>
          <article><span className="stat-icon blue">♙</span><div><strong>{scorecard.active_student_teams.toLocaleString('en-IN')}</strong><small>Student teams</small></div><b>LIVE</b></article>
          <article><span className="stat-icon purple">₹</span><div><strong>₹{scorecard.funds_pledged.toLocaleString('en-IN')}</strong><small>Impact funds unlocked</small></div><b>LIVE</b></article>
        </section>
        <section className="content-grid" id="projects">
          <div className="projects-panel">
            <div className="section-head"><div><span className="eyebrow">FROM PROBLEM TO PROGRESS</span><h3>Projects making a difference</h3></div><button onClick={() => setActiveView('projects')}>View all <span>→</span></button></div>
            <div className="project-list">{projects.map((project) => <article className="project-card" key={project.title}><div className={`project-art ${project.tone}`}><span>{project.tone === 'green' ? '◒' : project.tone === 'orange' ? '⌁' : '▰'}</span><i>{project.progress}%</i></div><div className="project-info"><div className="stage"><i className={project.tone}/>{project.stage}</div><h4>{project.title}</h4><p>{project.place}</p><small>{project.team}</small><div className="progress"><span style={{width: `${project.progress}%`}} /></div></div></article>)}</div>
          </div>
          <aside className="activity-panel"><div className="section-head"><div><span className="eyebrow">RIGHT NOW</span><h3>Live activity</h3></div><button aria-label="More activity">•••</button></div>
            <div className="activity"><span className="avatar green">API</span><div><p><strong>LokNiti backend</strong> {apiOnline ? 'is connected' : 'is waiting to connect'}</p><small>Live system status</small></div><b>{apiOnline ? '✓' : '!'}</b></div>
            <div className="activity"><span className="avatar orange">CSR</span><div><p><strong>Milestone funding</strong> is tracked by the API</p><small>Direct-to-institution model</small></div><b>₹</b></div>
            <div className="activity"><span className="avatar blue">GP</span><div><p><strong>Panchayat verification</strong> workflow is ready</p><small>Geotag + OTP endpoint</small></div><b>◎</b></div>
            <button className="feed-button" onClick={loadDashboard}>Refresh live data <span>→</span></button>
          </aside>
        </section>
        </> : activeView === 'challenges' ? <section className="entity-page">
          <div className="page-heading"><div><span className="eyebrow">CITIZEN-REPORTED NEEDS</span><h2>Challenges</h2><p>Verified local problems waiting for the right academic and industry partners.</p></div><div className="page-actions">{(authUser?.role === 'government' || authUser?.role === 'admin') && <button className="secondary-action" onClick={loadReviewQueue}>{reviewLoading ? 'Loading…' : 'Review queue'}</button>}<button className="report-button" onClick={() => setReportOpen(true)}>＋ New challenge</button></div></div>
          {reviewError && <p className="review-error">{reviewError}</p>}{reviewQueue.length > 0 && <section className="review-panel"><div><span className="eyebrow">HUMAN VERIFICATION REQUIRED</span><h3>Manual review queue</h3></div>{reviewQueue.map((item) => <article key={item.challenge.id}><div><span className="reference">{item.challenge.reference}</span><h4>{item.challenge.title}</h4><p>{item.reason || 'Automated checks require a human decision.'}</p><small>Priority {item.challenge.analysis.priority_score} · {item.challenge.location.locality}, {item.challenge.location.district}</small></div><div><button onClick={() => decideReview(item.challenge.id, 'approve')}>Approve</button><button className="reject" onClick={() => decideReview(item.challenge.id, 'reject')}>Reject</button></div></article>)}</section>}
          <div className="filter-bar"><button className="selected">All challenges</button><button>Under review</button><button>Matched</button><button>Resolved</button><button className="refresh-action" onClick={loadDashboard}>↻ Refresh</button></div>
          {challenges.length ? <div className="challenge-list">{challenges.map((challenge) => <article className="challenge-row" key={challenge.id}>
            <span className="challenge-symbol">◎</span><div className="challenge-main"><div><span className="reference">{challenge.reference}</span><span className={`status-tag ${challenge.status}`}>{challenge.status.replaceAll('_', ' ')}</span></div><h3>{challenge.title}</h3><p>{challenge.description}</p><small>⌖ {challenge.location.locality}, {challenge.location.district} · {new Date(challenge.created_at).toLocaleDateString('en-IN')}</small></div><div className="priority"><strong>{challenge.analysis.priority_score}</strong><small>priority</small><span>{challenge.analysis.domain.replaceAll('_', ' ')}</span></div>
          </article>)}</div> : <div className="empty-state"><span>◎</span><h3>No challenges reported yet</h3><p>Create the first report. It will appear here immediately after FastAPI accepts it.</p><button className="report-button" onClick={() => setReportOpen(true)}>Report an issue</button></div>}
        </section> : activeView === 'projects' ? <section className="entity-page">
          <div className="page-heading"><div><span className="eyebrow">ACADEMIC INNOVATION WORKSPACE</span><h2>Projects</h2><p>Capstone teams turning verified challenges into deployable solutions.</p></div><div className="page-actions">{(authUser?.role === 'faculty' || authUser?.role === 'admin') && <button className="report-button claim-button" onClick={() => {setClaimInstitution(authUser?.institution || '');setClaimOpen(true)}}>Claim challenge</button>}<button className="secondary-action" onClick={loadDashboard}>↻ Refresh projects</button></div></div>
          {academicError && <p className="review-error">{academicError}</p>}<div className="project-board">{projects.map((project) => <article className="board-card" key={project.title}><div className={`board-cover ${project.tone}`}><span>{project.tone === 'green' ? '◒' : project.tone === 'orange' ? '⌁' : '▰'}</span><b>{project.progress}%</b></div><div className="board-body"><span className="status-tag matched">{project.stage}</span><h3>{project.title}</h3><p>{project.team}</p><div className="progress"><span style={{width: `${project.progress}%`}} /></div><button onClick={() => project.id ? openWorkspace(project.id) : setAcademicError('Create or claim a live project to open its workspace.')}>{academicLoading ? 'Please wait…' : 'Open workspace →'}</button></div></article>)}</div>
          {!apiProjects.length && <p className="demo-note">Showing representative projects. Create projects through FastAPI Docs and refresh to replace these with live records.</p>}
        </section> : activeView === 'marketplace' ? <section className="entity-page">
          <div className="page-heading"><div><span className="eyebrow">INDUSTRY & IMPACT CAPITAL</span><h2>Partner marketplace</h2><p>Find mentors, labs, co-development partners and direct-to-institution funding.</p></div>{(authUser?.role === 'industry' || authUser?.role === 'admin') && <button className="report-button claim-button" onClick={registerIndustryPartner}>Register organisation</button>}</div>
          {academicError && <p className="review-error">{academicError}</p>}
          <div className="market-section"><div className="section-head"><div><span className="eyebrow">CAPABILITY NETWORK</span><h3>Industry partners</h3></div></div>{partners.length ? <div className="partner-grid">{partners.map((partner)=><article key={partner.id}><span>{partner.verified?'✓ VERIFIED':'PENDING REVIEW'}</span><h3>{partner.name}</h3><p>{partner.sector}</p><div>{partner.capabilities.map((item)=><small key={item}>{item}</small>)}</div>{(authUser?.role==='industry'||authUser?.role==='admin')&&<button onClick={()=>createIndustryOffer(partner.id)}>Offer support</button>}</article>)}</div>:<div className="empty-state compact"><h3>No partners registered yet</h3><p>Industry organisations can create the first capability profile.</p></div>}</div>
          <div className="market-section"><div className="section-head"><div><span className="eyebrow">OPEN COLLABORATION</span><h3>Offers for project teams</h3></div></div>{industryOffers.length?<div className="offer-list">{industryOffers.map((offer)=><article key={offer.id}><div><span className="status-tag matched">{offer.offer_type.replaceAll('_',' ')}</span><h4>{offer.title}</h4><p>{offer.partner_name} · {offer.details}</p></div><strong>{offer.amount?`₹${offer.amount.toLocaleString('en-IN')}`:`${offer.mentorship_hours} hrs`}</strong></article>)}</div>:<p className="demo-note">No industry offers have been posted yet.</p>}</div>
          <div className="market-section"><div className="section-head"><div><span className="eyebrow">FUNDING & GOVERNMENT CONVERGENCE</span><h3>Support a live project</h3></div></div><div className="funding-projects">{apiProjects.map((project)=><article key={project.id}><h4>{project.title}</h4><p>{project.institution} · ₹{project.requested_budget.toLocaleString('en-IN')} requested</p><div>{authUser?.role==='industry'&&<button onClick={()=>pledgeProject(project.id)}>Make pledge</button>}{['faculty','government','admin'].includes(authUser?.role||'')&&<button onClick={()=>matchProjectSchemes(project.id)}>Match schemes</button>}</div>{schemeMatches[project.id]?.map((scheme)=><a key={scheme.id} href={scheme.source_url} target="_blank" rel="noreferrer"><strong>{scheme.scheme_name}</strong><span>{scheme.match_score}% · {scheme.ministry}</span><small>{scheme.rationale}</small></a>)}</article>)}</div></div>
          {(authUser?.role==='faculty'||authUser?.role==='admin')&&<div className="market-section"><div className="section-head"><div><span className="eyebrow">FROM PROJECT TO VENTURE</span><h3>Incubation handoff</h3></div></div><div className="funding-projects">{apiProjects.map((project)=><article key={project.id}><h4>{project.title}</h4><p>Package the problem, prototype readiness, IP status and funding requirement for an incubator.</p><button onClick={()=>prepareIncubation(project.id)}>Prepare package</button></article>)}</div></div>}
        </section> : activeView === 'community' ? <section className="entity-page">
          <div className="page-heading"><div><span className="eyebrow">ONE SHARED MISSION</span><h2>Community network</h2><p>Citizens, institutions, industry, and government working in one transparent loop.</p></div></div>
          <div className="community-grid"><article><span>●</span><strong>Citizen reporters</strong><b>{scorecard.challenges_reported}</b><p>Local residents and community bodies identifying real needs.</p></article><article><span>♙</span><strong>Student teams</strong><b>{scorecard.active_student_teams}</b><p>Multidisciplinary capstone teams building deployable solutions.</p></article><article><span>◇</span><strong>Industry partners</strong><b>Open</b><p>CSR funders, mentors, labs, startups, and technology partners.</p></article><article><span>◎</span><strong>Panchayat validators</strong><b>Field</b><p>Local authorities verifying that deployments work on the ground.</p></article></div>
          {(authUser?.role==='panchayat'||authUser?.role==='admin')&&<div className="field-panel"><div><span className="eyebrow">SECURE FIELD CLOSURE</span><h3>Deployments awaiting verification</h3></div>{apiProjects.filter((project)=>project.stage==='verification').map((project)=><article key={project.id}><div><strong>{project.title}</strong><p>{project.institution}</p></div><button onClick={()=>verifyInField(project.id)}>Verify with OTP + GPS</button></article>)}</div>}
        </section> : <section className="entity-page">
          <div className="page-heading"><div><span className="eyebrow">PUBLIC ACCOUNTABILITY</span><h2>Impact scorecard</h2><p>Live outcomes calculated from verified backend records.</p></div><div className="page-actions">{(authUser?.role==='government'||authUser?.role==='admin')&&<button className="secondary-action" onClick={loadGovernmentData}>Government view</button>}<button className="secondary-action" onClick={loadDashboard}>↻ Refresh data</button></div></div>
          <div className="impact-grid"><article><span>Resolution rate</span><strong>{scorecard.challenges_reported ? Math.round(scorecard.verified_solutions / scorecard.challenges_reported * 100) : 0}%</strong><div className="impact-meter"><i style={{width: `${scorecard.challenges_reported ? Math.round(scorecard.verified_solutions / scorecard.challenges_reported * 100) : 0}%`}} /></div></article><article><span>Total challenges</span><strong>{scorecard.challenges_reported}</strong><p>Reports received across districts</p></article><article><span>Verified deployments</span><strong>{scorecard.verified_solutions}</strong><p>Closed with field verification</p></article><article><span>Active teams</span><strong>{scorecard.active_student_teams}</strong><p>Student capstone collaborations</p></article><article className="wide"><span>Funds pledged</span><strong>₹{scorecard.funds_pledged.toLocaleString('en-IN')}</strong><p>Tracked commitments against project milestones. LokNiti never holds the funds.</p></article></div>
          {governmentData&&<section className="government-panel"><div><span>Pending reviews</span><strong>{governmentData.pending_reviews}</strong></div><div><span>Awaiting field verification</span><strong>{governmentData.pending_verifications}</strong></div><div><span>Paid funding</span><strong>₹{governmentData.paid_amount.toLocaleString('en-IN')}</strong></div><div><span>Released tranches</span><strong>{governmentData.released_tranches}</strong></div><article><h3>District demand</h3>{Object.entries(governmentData.challenges_by_district).map(([name,count])=><p key={name}><span>{name}</span><strong>{count}</strong></p>)}</article><article><h3>Funding status</h3>{Object.entries(governmentData.funding_by_status).map(([name,count])=><p key={name}><span>{name.replaceAll('_',' ')}</span><strong>{count}</strong></p>)}</article></section>}
        </section>}
      </section>
      {reportOpen && <div className="modal-backdrop" onMouseDown={() => setReportOpen(false)}><section className="report-modal" role="dialog" aria-modal="true" aria-labelledby="report-title" onMouseDown={(e) => e.stopPropagation()}><button className="close" onClick={() => setReportOpen(false)} aria-label="Close">×</button>{!submitted ? <form onSubmit={submitChallenge}><span className="modal-icon">◉</span><span className="eyebrow">VOICE-FIRST REPORTING</span><h2 id="report-title">Tell us what needs fixing</h2><p>Speak in your own language, type the issue, and attach field evidence. Media is stored privately.</p><button type="button" className={`record-button ${recording ? 'recording' : ''}`} onClick={toggleRecording}><span>{recording ? '■' : '●'}</span>{recording ? 'Tap to finish recording' : 'Record a voice report'}</button><div className="or"><span/>or type your issue<span/></div><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the issue in a few words…" aria-label="Issue description"/><div className="location-row"><select value={district} onChange={(event) => setDistrict(event.target.value)} aria-label="District"><option>Ranchi</option><option>Dumka</option><option>Khunti</option><option>Deoghar</option><option>East Singhbhum</option><option>West Singhbhum</option></select><input value={locality} onChange={(event) => setLocality(event.target.value)} placeholder="Village / locality" aria-label="Village or locality"/></div><input ref={fileInputRef} className="hidden-file-input" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/*,application/pdf" onChange={chooseFiles}/><div className="upload-row"><button type="button" onClick={() => fileInputRef.current?.click()}>▧ Add media / document</button><button type="button" className={coordinates ? 'captured' : ''} onClick={useMyLocation}>{locating ? 'Locating…' : coordinates ? '✓ GPS captured' : '⌖ Use my location'}</button></div>{attachments.length > 0 && <div className="attachment-list">{attachments.map((file, index) => <span key={`${file.name}-${index}`}>{file.type.startsWith('audio/') ? '◉' : file.type.startsWith('image/') ? '▧' : file.type.startsWith('video/') ? '▶' : '▤'} {file.name}<button type="button" aria-label={`Remove ${file.name}`} onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}>×</button></span>)}</div>}{uploadProgress && <p className="upload-progress">{uploadProgress}</p>}{error && <p className="form-error">{error}</p>}<button className="submit-report" type="submit" disabled={submitting}>{submitting ? uploadProgress || 'Submitting…' : 'Create my report'} <span>→</span></button></form> : <div className="success"><span>✓</span><h2>Report received</h2><p>Your report <strong>{reference}</strong> and its evidence are safely stored and included in the live dashboard.</p><button onClick={() => {setReportOpen(false);setSubmitted(false);setReference('')}}>Back to dashboard</button></div>}</section></div>}
      {claimOpen && <div className="modal-backdrop" onMouseDown={() => setClaimOpen(false)}><section className="report-modal auth-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><button className="close" onClick={() => setClaimOpen(false)}>×</button><span className="modal-icon">♙</span><span className="eyebrow">FACULTY CHALLENGE CLAIM</span><h2>Start an academic project</h2><p>Choose a verified local challenge and create its supervised student workspace.</p><form onSubmit={claimChallenge}><select value={claimChallengeId} onChange={(event) => {setClaimChallengeId(event.target.value);const selected=challenges.find((item) => item.id === event.target.value);if(selected)setClaimTitle(selected.title)}} required><option value="">Select a challenge</option>{challenges.filter((item) => !['claimed','resolved','rejected','duplicate'].includes(item.status)).map((item) => <option key={item.id} value={item.id}>{item.reference} · {item.title}</option>)}</select><input value={claimTitle} onChange={(event) => setClaimTitle(event.target.value)} placeholder="Project title" required minLength={5}/><input value={claimInstitution} onChange={(event) => setClaimInstitution(event.target.value)} placeholder="Institution" required minLength={2}/><input value={claimStudents} onChange={(event) => setClaimStudents(event.target.value)} placeholder="Student names, separated by commas" required/><div className="claim-numbers"><label>Credits<input type="number" min="1" max="40" value={claimCredits} onChange={(event) => setClaimCredits(Number(event.target.value))}/></label><label>Budget ₹<input type="number" min="0" value={claimBudget} onChange={(event) => setClaimBudget(Number(event.target.value))}/></label></div>{academicError && <p className="form-error">{academicError}</p>}<button className="submit-report" disabled={academicLoading}>{academicLoading ? 'Creating workspace…' : 'Claim and create workspace'}</button></form></section></div>}
      {workspace && <div className="modal-backdrop" onMouseDown={() => setWorkspace(null)}><section className="workspace-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><button className="close" onClick={() => setWorkspace(null)}>×</button><span className="eyebrow">STUDENT–FACULTY WORKSPACE</span><h2>{workspace.project.title}</h2><p>{workspace.project.institution} · {workspace.project.academic_credits} credits · ₹{workspace.project.requested_budget.toLocaleString('en-IN')} requested</p>{academicError && <p className="review-error">{academicError}</p>}<div className="workspace-actions"><button onClick={addTask}>＋ Task</button><button onClick={mapCredit}>ABC credit</button><button onClick={addMessage}>Message</button><button onClick={searchPriorArt}>Prior-art search</button></div><div className="workspace-grid"><section><h3>Tasks</h3>{workspace.tasks.length ? workspace.tasks.map((task) => <article key={task.id}><strong>{task.title}</strong><span>{task.status.replaceAll('_',' ')}</span>{task.status !== 'done' && <button onClick={() => workspaceAction(`tasks/${task.id}`, 'PATCH', {status:'done'})}>Mark done</button>}</article>) : <p>No tasks yet.</p>}</section><section><h3>NEP / ABC credits</h3>{workspace.credits.length ? workspace.credits.map((credit) => <article key={credit.id}><strong>{credit.student_name}</strong><span>{credit.credits} credits · Level {credit.nep_level}</span><small>{credit.abc_reference}</small></article>) : <p>No credit mappings yet.</p>}</section><section><h3>Team messages</h3>{workspace.messages.length ? workspace.messages.map((message) => <article key={message.id}><strong>{message.sender_name}</strong><p>{message.body}</p></article>) : <p>No messages yet.</p>}</section><section><h3>Prior art</h3>{workspace.prior_art_searches.length ? workspace.prior_art_searches.map((search) => <article key={search.id}><strong>{search.query}</strong><span>{search.results.length} scholarly matches</span>{search.results.slice(0,2).map((result) => <a key={result.url} href={result.url} target="_blank" rel="noreferrer">{result.title} {result.year ? `(${result.year})` : ''}</a>)}<a href={search.patent_search_url} target="_blank" rel="noreferrer">Search related patents ↗</a></article>) : <p>No searches saved yet.</p>}</section></div></section></div>}
      {notifications && <div className="modal-backdrop" onMouseDown={()=>setNotifications(null)}><section className="notification-modal" role="dialog" aria-modal="true" onMouseDown={(event)=>event.stopPropagation()}><button className="close" onClick={()=>setNotifications(null)}>×</button><span className="eyebrow">YOUR LOKNITI UPDATES</span><h2>Notifications</h2>{notifications.length?notifications.map((item)=><button key={item.id} className={item.read?'read':''} onClick={()=>markNotificationRead(item.id)}><strong>{item.title}</strong><p>{item.body}</p><small>{new Date(item.created_at).toLocaleString('en-IN')} · {item.delivery_status.replaceAll('_',' ')}</small></button>):<p>No notifications yet.</p>}</section></div>}
      {authOpen && <div className="modal-backdrop" onMouseDown={() => setAuthOpen(false)}><section className="report-modal auth-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><button className="close" onClick={() => setAuthOpen(false)} aria-label="Close">×</button><span className="modal-icon">✦</span><span className="eyebrow">SECURE LOKNITI ACCESS</span><h2>{authMode === 'signin' ? 'Welcome back' : 'Join the network'}</h2><p>Sign in to access role-specific academic, industry, verification and government workflows.</p><form onSubmit={submitAuth}>{authMode === 'signup' && <><input value={authName} onChange={(event) => setAuthName(event.target.value)} placeholder="Full name" required minLength={2}/><select value={authRole} onChange={(event) => setAuthRole(event.target.value)}><option value="citizen">Citizen / Reporter</option><option value="faculty">Faculty</option><option value="student">Student</option><option value="industry">Industry / CSR</option><option value="panchayat">Panchayat / ULB</option><option value="government">Government official</option></select></>}<input type="email" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} placeholder="Email address" required/><input type="password" value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} placeholder="Password (8+ characters)" required minLength={8}/>{authError && <p className="form-error">{authError}</p>}<button className="submit-report" disabled={authLoading}>{authLoading ? 'Please wait…' : authMode === 'signin' ? 'Sign in securely' : 'Create account'}</button></form><button className="auth-switch" onClick={() => {setAuthMode(authMode === 'signin' ? 'signup' : 'signin');setAuthError('')}}>{authMode === 'signin' ? 'New to LokNiti? Create an account' : 'Already registered? Sign in'}</button></section></div>}
    </main>
  );
}
