import { useEffect, useMemo, useRef, useState } from 'react';
import { auth, api } from '@appdeploy/client';
import {
  Activity,
  Archive,
  ArrowDownToLine,
  Bot,
  Check,
  ChevronRight,
  Cloud,
  Code2,
  Film,
  FolderOpen,
  Globe2,
  HardDrive,
  Instagram,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  PackagePlus,
  Play,
  Plus,
  Puzzle,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Upload,
  Video,
  WandSparkles,
  X,
  Youtube,
  Facebook,
  FileText,
  Mic2,
  Image as ImageIcon,
  Clock3,
  Scissors,
  Captions,
  Gauge,
  Workflow,
  ChartNoAxesCombined,
  CalendarDays,
  Volume2,
  Database,
} from 'lucide-react';

type Item = {
  id: string;
  name: string;
  description?: string;
  kind?: string;
  status?: string;
  createdAt?: string;
  filename?: string;
  size?: number;
  path?: string;
  platform?: string;
  scheduledAt?: string;
  approvalStatus?: string;
  notes?: string;
};
type Section =
  | 'overview'
  | 'studio'
  | 'tools'
  | 'projects'
  | 'library'
  | 'plugins'
  | 'skills'
  | 'publishing'
  | 'plans'
  | 'settings';

const starterSkills = [
  {
    name: 'Hindi Script Writer',
    description: 'Natural Hindi scripts with hooks and scene beats.',
  },
  {
    name: 'English Script Writer',
    description: 'Clear English scripts for short and long formats.',
  },
  {
    name: 'YouTube SEO',
    description: 'Titles, descriptions, tags and thumbnail concepts.',
  },
  {
    name: 'Reels Storyboard',
    description: 'Vertical-first storyboards for Reels and Shorts.',
  },
  {
    name: 'Subtitle Editor',
    description: 'Readable bilingual captions and timing notes.',
  },
];

const SOCIAL_PLATFORMS = ['YouTube', 'Instagram', 'TikTok', 'LinkedIn', 'X', 'Facebook', 'Pinterest', 'Threads', 'Reddit', 'Snapchat', 'Telegram', 'Slack', 'Discord', 'Mastodon', 'Bluesky'];

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const chunkSize = 0x8000;
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

const MAX_CLOUD_UPLOAD_BYTES = 3_975_000;

const defaultSettings: Record<string, string | boolean> = {
  workspaceName: 'My Bharat AI Workspace',
  profileVisibility: 'Private',
  appLanguage: 'Hindi',
  theme: 'dark',
  fontSize: 'Medium',
  layoutDensity: 'Comfortable',
  defaultProvider: 'Bharat AI',
  defaultModel: 'Automatic',
  fallbackProvider: 'None',
  resolution: '1080p',
  aspectRatio: '9:16',
  frameRate: '30 FPS',
  videoFormat: 'MP4',
  autoCaptions: true,
  storageMode: 'Cloud',
  autoSave: true,
  backupFrequency: 'Weekly',
  generationComplete: true,
  generationFailed: true,
  securityAlerts: true,
  weeklyDigest: false,
  preferredPlan: 'Free',
  billingNotice: true,
  loginAlerts: true,
  rememberSession: true,
  privateAnalytics: true,
  publishApproval: true,
  defaultPublishTarget: 'YouTube',
  developerMode: false,
  diagnostics: true,
  voiceLanguage: 'Hindi',
  voiceAccent: 'Indian',
  voiceRate: '0.95',
  shortsTemplate: 'Fast hook',
  longTemplate: 'Storytelling',
  squareTemplate: 'Social promo',
  contentLanguage: 'Hindi + English',
  contentCategory: 'Education',
  contentStyle: 'Informative',
  helpPreference: 'FAQ first',
  releaseNotes: true,
};

const settingsGroups: {
  id: string;
  title: string;
  description: string;
  icon: any;
  fields: { key: string; label: string; type: 'text' | 'select' | 'toggle'; options?: string[]; adminOnly?: boolean }[];
}[] = [
  { id: 'account', title: 'Account & Profile', description: 'Workspace identity and profile preferences.', icon: LockKeyhole, fields: [
    { key: 'workspaceName', label: 'Workspace name', type: 'text' },
    { key: 'profileVisibility', label: 'Workspace visibility', type: 'select', options: ['Private', 'Only me'] },
  ] },
  { id: 'appearance', title: 'Appearance', description: 'Personalize the app display on mobile and desktop.', icon: LayoutDashboard, fields: [
    { key: 'theme', label: 'Theme', type: 'select', options: ['dark', 'light'] },
    { key: 'appLanguage', label: 'App language', type: 'select', options: ['Hindi', 'English', 'Hinglish'] },
    { key: 'fontSize', label: 'Font size', type: 'select', options: ['Small', 'Medium', 'Large'] },
    { key: 'layoutDensity', label: 'Layout density', type: 'select', options: ['Comfortable', 'Compact'] },
  ] },
  { id: 'ai-provider', title: 'AI Provider', description: 'Choose generation defaults. Credentials remain in secure backend Secrets.', icon: Bot, fields: [
    { key: 'defaultProvider', label: 'Default provider', type: 'select', options: ['Bharat AI', 'Google AI', 'Runway', 'ElevenLabs', 'Other'] },
    { key: 'defaultModel', label: 'Default model', type: 'select', options: ['Automatic', 'Fast', 'Balanced', 'Quality'] },
    { key: 'fallbackProvider', label: 'Fallback provider', type: 'select', options: ['None', 'Bharat AI', 'Google AI'] },
  ] },
  { id: 'video', title: 'Video Settings', description: 'Default production and export preferences.', icon: Video, fields: [
    { key: 'resolution', label: 'Resolution', type: 'select', options: ['720p', '1080p', '4K'] },
    { key: 'aspectRatio', label: 'Aspect ratio', type: 'select', options: ['9:16', '16:9', '1:1'] },
    { key: 'frameRate', label: 'Frame rate', type: 'select', options: ['24 FPS', '30 FPS', '60 FPS'] },
    { key: 'videoFormat', label: 'Preferred format', type: 'select', options: ['MP4', 'WebM', 'MOV'] },
    { key: 'autoCaptions', label: 'Prepare caption drafts by default', type: 'toggle' },
  ] },
  { id: 'storage', title: 'Storage', description: 'Cloud-first saving and backup preferences.', icon: Cloud, fields: [
    { key: 'storageMode', label: 'Primary storage', type: 'select', options: ['Cloud', 'Device'] },
    { key: 'autoSave', label: 'Auto-save settings after pressing Save', type: 'toggle' },
    { key: 'backupFrequency', label: 'Backup reminder', type: 'select', options: ['Daily', 'Weekly', 'Monthly', 'Off'] },
  ] },
  { id: 'notifications', title: 'Notifications', description: 'Choose which workspace events should be highlighted.', icon: Activity, fields: [
    { key: 'generationComplete', label: 'Generation completed', type: 'toggle' },
    { key: 'generationFailed', label: 'Generation failed', type: 'toggle' },
    { key: 'securityAlerts', label: 'Security alerts', type: 'toggle' },
    { key: 'weeklyDigest', label: 'Weekly activity summary', type: 'toggle' },
  ] },
  { id: 'plans', title: 'Plans & Billing', description: 'Review your plan preference and billing readiness.', icon: Sparkles, fields: [
    { key: 'preferredPlan', label: 'Preferred plan', type: 'select', options: ['Free', 'Low', 'Medium', 'High', 'Power+'] },
    { key: 'billingNotice', label: 'Show billing and plan notices', type: 'toggle' },
  ] },
  { id: 'security', title: 'Security & Privacy', description: 'Privacy preferences and existing account protection tools.', icon: ShieldCheck, fields: [
    { key: 'loginAlerts', label: 'Show login/security alerts', type: 'toggle' },
    { key: 'rememberSession', label: 'Remember this signed-in session', type: 'toggle' },
    { key: 'privateAnalytics', label: 'Keep workspace analytics private', type: 'toggle' },
  ] },
  { id: 'oracle', title: 'Oracle Database', description: 'Prepare a secure Oracle REST Data Services connection for workspace data.', icon: Database, fields: [] },
  { id: 'connected', title: 'Connected Apps', description: 'Review integrations and publishing defaults.', icon: Puzzle, fields: [
    { key: 'publishApproval', label: 'Require approval before publishing', type: 'toggle' },
    { key: 'defaultPublishTarget', label: 'Default publishing destination', type: 'select', options: ['YouTube', 'Instagram', 'Facebook'] },
  ] },
  { id: 'advanced', title: 'Advanced', description: 'Developer preferences and server-enforced admin controls.', icon: Code2, fields: [
    { key: 'developerMode', label: 'Developer mode preference', type: 'toggle' },
    { key: 'diagnostics', label: 'Show diagnostic information', type: 'toggle' },
  ] },
  { id: 'voice', title: 'AI Voice Settings', description: 'Set defaults for voice previews and connected speech tools.', icon: Mic2, fields: [
    { key: 'voiceLanguage', label: 'Voice language', type: 'select', options: ['Hindi', 'English', 'Hinglish', 'Spanish', 'French', 'Arabic'] },
    { key: 'voiceAccent', label: 'Voice accent preference', type: 'select', options: ['Indian', 'Neutral', 'British', 'American'] },
    { key: 'voiceRate', label: 'Preview speech rate', type: 'select', options: ['0.75', '0.85', '0.95', '1.0', '1.1', '1.2'] },
  ] },
  { id: 'templates', title: 'Default Templates', description: 'Choose the starting style for each video format.', icon: FileText, fields: [
    { key: 'shortsTemplate', label: 'Shorts / Reels template', type: 'select', options: ['Fast hook', 'Tutorial', 'Storytelling', 'Product showcase'] },
    { key: 'longTemplate', label: 'Long video template', type: 'select', options: ['Storytelling', 'Documentary', 'Tutorial', 'Interview'] },
    { key: 'squareTemplate', label: 'Square social template', type: 'select', options: ['Social promo', 'Quote card', 'Product showcase'] },
  ] },
  { id: 'content', title: 'Content Preferences', description: 'Set the usual language, category and creative direction.', icon: ImageIcon, fields: [
    { key: 'contentLanguage', label: 'Content language', type: 'select', options: ['Hindi', 'Hindi + English', 'English', 'Hinglish'] },
    { key: 'contentCategory', label: 'Preferred category', type: 'select', options: ['Education', 'Entertainment', 'Technology', 'Gaming', 'News explainer', 'Lifestyle'] },
    { key: 'contentStyle', label: 'Content style', type: 'select', options: ['Informative', 'Storytelling', 'Energetic', 'Documentary', 'Simple'] },
  ] },
  { id: 'support', title: 'Help & Support', description: 'Find help and prepare a useful bug report.', icon: FileText, fields: [
    { key: 'helpPreference', label: 'Help preference', type: 'select', options: ['FAQ first', 'Troubleshooting steps', 'Bug report'] },
  ] },
  { id: 'about', title: 'About App', description: 'App information, release notes and policy status.', icon: Globe2, fields: [
    { key: 'releaseNotes', label: 'Show release notes when available', type: 'toggle' },
  ] },
];

const defaultAdminSettings: Record<string, boolean> = {
  maintenanceMode: false,
  requirePluginReview: true,
};


function aiErrorMessage(err: any, fallback: string) {
  const payload = err?.response?.data ?? err?.data ?? {};
  const serverMessage = payload?.error || payload?.message;
  if (typeof serverMessage === 'string' && serverMessage.trim()) return serverMessage;
  const status = err?.response?.status ?? err?.status;
  if (status === 429 || /429|rate.?limit|usage limit/i.test(err?.message || '')) {
    return 'Bharat AI की आज की AI generation limit पूरी हो गई है। कृपया limit reset होने के बाद दोबारा कोशिश करें।';
  }
  return err?.message || fallback;
}

function App() {
  const [user, setUser] = useState<any>(undefined);
  const [section, setSection] = useState<Section>('overview');
  const [activePlan] = useState('Free');
  const planNames = ['Free', 'Low', 'Medium', 'High', 'Power+'];
  const [preferredPlan, setPreferredPlan] = useState(() => { try { const saved = localStorage.getItem('bharat-ai-preferred-plan') || 'Free'; return planNames.includes(saved) ? saved : 'Free'; } catch { return 'Free'; } });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { return localStorage.getItem('bharat-ai-theme') === 'light' ? 'light' : 'dark'; }
    catch { return 'dark'; }
  });
  const [projects, setProjects] = useState<Item[]>([]);
  const [plugins, setPlugins] = useState<Item[]>([]);
  const [pluginSearch, setPluginSearch] = useState('');
  const [pluginCategory, setPluginCategory] = useState('All');
  const [pluginView, setPluginView] = useState<'discover' | 'installed'>('discover');
  const [pluginCredentialStatus, setPluginCredentialStatus] = useState<string[]>([]);
  const [pluginStatusBusy, setPluginStatusBusy] = useState(false);
  const [pluginAutomation, setPluginAutomation] = useState(false);
  const [pluginAutomationTarget, setPluginAutomationTarget] = useState('Video workflow');
  const [pluginManagerTab, setPluginManagerTab] = useState<'connections' | 'permissions' | 'activity' | 'automation' | 'updates' | 'intelligence'>('connections');
  const [workflowSteps, setWorkflowSteps] = useState<string[]>(['Script Writer', 'Scene Generator', 'Voice Studio']);
  const [pluginRating, setPluginRating] = useState(5);
  const [pluginReview, setPluginReview] = useState('');
  const [pluginActivity, setPluginActivity] = useState<string[]>([]);
  const [skills, setSkills] = useState<Item[]>([]);
  const [assets, setAssets] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState('Hindi + English');
  const [format, setFormat] = useState('Shorts / Reels');
  const [duration, setDuration] = useState('45 seconds');
  const [scriptDraft, setScriptDraft] = useState('');
  const [generating, setGenerating] = useState(false);
  const [imageGenerating, setImageGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState('');
  const [draft, setDraft] = useState<Item | null>(null);
  const [showAdd, setShowAdd] = useState<'plugin' | 'skill' | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [localFiles, setLocalFiles] = useState<File[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [youtubeStatus, setYoutubeStatus] = useState<{ configured: boolean; connected: boolean; connectedAt?: string | null }>({ configured: false, connected: false });
  const [youtubeBusy, setYoutubeBusy] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [securityStatus, setSecurityStatus] = useState<any>(null);
  const [securityLogs, setSecurityLogs] = useState<any[]>([]);
  const [securityBusy, setSecurityBusy] = useState(false);
  const [captionDraft, setCaptionDraft] = useState('');
  const [editorPreviewUrl, setEditorPreviewUrl] = useState('');
  const [editorFileName, setEditorFileName] = useState('');
  const [sessionUsage, setSessionUsage] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bharat-ai-local-usage') || '{}');
      return { scripts: Number(saved.scripts) || 0, images: Number(saved.images) || 0 };
    } catch {
      return { scripts: 0, images: 0 };
    }
  });
  const [publishItems, setPublishItems] = useState<Item[]>([]);
  const [publishTitle, setPublishTitle] = useState('');
  const [publishPlatforms, setPublishPlatforms] = useState<string[]>(['YouTube', 'Instagram', 'Facebook']);
  const [publishDate, setPublishDate] = useState('');
  const [publishNotes, setPublishNotes] = useState('');
  const [publishBusy, setPublishBusy] = useState(false);
  const [youtubeFile, setYoutubeFile] = useState<File | null>(null);
  const [youtubeTitle, setYoutubeTitle] = useState('');
  const [youtubeDescription, setYoutubeDescription] = useState('');
  const [youtubeTags, setYoutubeTags] = useState('');
  const [youtubePrivacy, setYoutubePrivacy] = useState('private');
  const [youtubeUploadBusy, setYoutubeUploadBusy] = useState(false);
  const [youtubeUploadProgress, setYoutubeUploadProgress] = useState(0);
  const [youtubeAnalytics, setYoutubeAnalytics] = useState<{ channelTitle: string; views: string; subscribers: string; videos: string } | null>(null);
  const [analyticsBusy, setAnalyticsBusy] = useState(false);
  const [translationInput, setTranslationInput] = useState('');
  const [translationTarget, setTranslationTarget] = useState('Hindi');
  const [translationOutput, setTranslationOutput] = useState('');
  const [translationBusy, setTranslationBusy] = useState(false);
  const [speechRate, setSpeechRate] = useState(0.95);
  const [clipStart, setClipStart] = useState('0');
  const [clipEnd, setClipEnd] = useState('10');
  const [thumbnailTitle, setThumbnailTitle] = useState('');
  const [contentPlan, setContentPlan] = useState('');
  const [plannerBusy, setPlannerBusy] = useState(false);
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentSummary, setAgentSummary] = useState('');
  const [healthReport, setHealthReport] = useState<any>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [speechPitch, setSpeechPitch] = useState(1);
  const [thirtyDayPlan, setThirtyDayPlan] = useState('');
  const [extendedPlannerBusy, setExtendedPlannerBusy] = useState(false);
  const [seoPack, setSeoPack] = useState('');
  const [seoBusy, setSeoBusy] = useState(false);
  const [apiProbeResults, setApiProbeResults] = useState<Array<{ name: string; status: string; durationMs: number }>>([]);
  const [apiProbeBusy, setApiProbeBusy] = useState(false);
  const [shotList, setShotList] = useState('');
  const [workflowPreset, setWorkflowPreset] = useState('Shorts launch');
  const [workflowChecklist, setWorkflowChecklist] = useState('');

  const [settingsData, setSettingsData] = useState<Record<string, string | boolean>>({ ...defaultSettings });
  const [settingsRole, setSettingsRole] = useState<'user' | 'admin'>('user');
  const [settingsTab, setSettingsTab] = useState('account');
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsUpdatedAt, setSettingsUpdatedAt] = useState('');
  const [adminSettingsData, setAdminSettingsData] = useState<Record<string, boolean>>({ ...defaultAdminSettings });
  const [adminSettingsBusy, setAdminSettingsBusy] = useState(false);

  const editorPlayerRef = useRef<HTMLVideoElement>(null);
  const youtubeUploadRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    auth
      .getUser()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);
  useEffect(() => {
    if (user) {
      refresh();
      loadPublishItems();
      loadSettings();
      api.get('/api/youtube/status')
        .then(res => setYoutubeStatus(res.data))
        .catch(() => setYoutubeStatus({ configured: false, connected: false }));
    }
  }, [user]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const youtubeResult = params.get('youtube');
    if (!youtubeResult) return;
    if (youtubeResult === 'connected') {
      setNotice('YouTube successfully connected. You can now return to Social Publishing.');
    } else if (youtubeResult === 'cancelled') {
      setNotice('YouTube connection was cancelled. You can try again from Social Publishing.');
    } else {
      setNotice('YouTube connection could not be completed. Check the OAuth Redirect URI and try again.');
    }
    window.history.replaceState({}, document.title, window.location.pathname);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('bharat-ai-theme', theme); } catch { /* storage may be unavailable */ }
  }, [theme]);

  useEffect(() => {
    try { localStorage.setItem('bharat-ai-local-usage', JSON.stringify(sessionUsage)); } catch { /* local storage may be unavailable */ }
  }, [sessionUsage]);

  useEffect(() => () => {
    if (editorPreviewUrl) URL.revokeObjectURL(editorPreviewUrl);
  }, [editorPreviewUrl]);

  async function refresh() {
    setBusy(true);
    try {
      const [p, pl, sk, a] = await Promise.all([
        api.get('/api/projects'),
        api.get('/api/plugins'),
        api.get('/api/skills'),
        api.get('/api/assets'),
      ]);
      setProjects(p.data.items || []);
      setPlugins(pl.data.items || []);
      setSkills(sk.data.items || []);
      setAssets(a.data.items || []);
    } catch (e: any) {
      setNotice(e?.message || 'Could not load workspace data.');
    } finally {
      setBusy(false);
    }
  }

  async function loadPublishItems() {
    try {
      const res = await api.get('/api/publishing');
      setPublishItems(res.data.items || []);
    } catch (e: any) {
      setNotice(e?.response?.data?.error || e?.message || 'Publishing queue could not be loaded.');
    }
  }

  function togglePublishPlatform(platform: string) {
    setPublishPlatforms(current => current.includes(platform)
      ? current.filter(item => item !== platform)
      : [...current, platform]);
  }

  async function addPublishItem() {
    if (!publishTitle.trim() || !publishDate || publishPlatforms.length === 0) {
      setNotice('पोस्ट का नाम, कम से कम एक प्लेटफॉर्म और शेड्यूल तारीख/समय चुनें।');
      return;
    }
    const scheduled = new Date(publishDate);
    if (Number.isNaN(scheduled.getTime()) || scheduled.getTime() <= Date.now()) {
      setNotice('कृपया भविष्य की तारीख और समय चुनें।');
      return;
    }
    setPublishBusy(true);
    const created: Item[] = [];
    const failures: string[] = [];
    try {
      for (const platform of publishPlatforms) {
        try {
          const res = await api.post('/api/publishing', {
            name: publishTitle.trim(),
            platform,
            scheduledAt: scheduled.toISOString(),
            notes: publishNotes.trim(),
          });
          created.push(res.data.item);
        } catch (e: any) {
          failures.push(platform + ': ' + (e?.response?.data?.error || e?.message || 'Save failed'));
        }
      }
      if (created.length) {
        setPublishItems(current => [...created, ...current]);
        setPublishTitle('');
        setPublishNotes('');
      }
      if (failures.length) {
        setNotice(created.length + ' platform schedules saved. Could not save: ' + failures.join('; '));
      } else {
        setNotice(created.length + ' प्लेटफॉर्म के लिए पोस्ट कैलेंडर में सेव हुई और approval queue में भेजी गई।');
      }
    } finally {
      setPublishBusy(false);
    }
  }

  async function updatePublishStatus(item: Item, approvalStatus: string) {
    setPublishBusy(true);
    try {
      const res = await api.put('/api/publishing/' + item.id, { approvalStatus });
      setPublishItems(v => v.map(x => x.id === item.id ? res.data.item : x));
      setNotice(approvalStatus === 'Approved' ? 'पोस्ट अप्रूव हो गई। प्लेटफॉर्म पर अपलोड अभी अलग से करना होगा।' : 'पोस्ट की स्थिति अपडेट हो गई।');
    } catch (e: any) {
      setNotice(e?.response?.data?.error || e?.message || 'Approval status update नहीं हुआ।');
    } finally {
      setPublishBusy(false);
    }
  }

  async function deletePublishItem(item: Item) {
    if (!confirm('इस scheduled post को हटाना है?')) return;
    try {
      await api.delete('/api/publishing/' + item.id);
      setPublishItems(v => v.filter(x => x.id !== item.id));
      setNotice('Scheduled post हटा दी गई।');
    } catch (e: any) {
      setNotice(e?.response?.data?.error || e?.message || 'Post हटाई नहीं जा सकी।');
    }
  }

  async function connectYouTube() {
    setYoutubeBusy(true);
    setNotice('');
    try {
      const res = await api.get('/api/youtube/connect');
      const authorizationUrl = res.data.authorizationUrl;
      if (!authorizationUrl) throw new Error('Google authorization link was not returned.');
      window.location.assign(authorizationUrl);
    } catch (e: any) {
      setNotice(e?.response?.data?.error || e?.message || 'YouTube sign-in could not start. Check OAuth credentials and redirect URI.');
      setYoutubeBusy(false);
    }
  }

  async function uploadToYouTube() {
    if (!youtubeStatus.connected) {
      setNotice('पहले YouTube account connect करें।');
      return;
    }
    if (!youtubeFile || !youtubeTitle.trim()) {
      setNotice('वीडियो फ़ाइल और title चुनें।');
      return;
    }
    if (!youtubeFile.type.startsWith('video/')) {
      setNotice('कृपया MP4 या अन्य supported video file चुनें।');
      return;
    }
    setYoutubeUploadBusy(true);
    setYoutubeUploadProgress(0);
    try {
      const tokenResult = await api.post('/api/youtube/access-token');
      const metadata = {
        snippet: {
          title: youtubeTitle.trim().slice(0, 100),
          description: youtubeDescription.trim().slice(0, 5000),
          tags: youtubeTags.split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 500),
          categoryId: '22',
        },
        status: { privacyStatus: youtubePrivacy, selfDeclaredMadeForKids: false },
      };
      const start = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + tokenResult.data.accessToken,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Length': String(youtubeFile.size),
          'X-Upload-Content-Type': youtubeFile.type,
        },
        body: JSON.stringify(metadata),
      });
      if (!start.ok) {
        const detail = await start.json().catch(() => ({}));
        throw new Error(detail?.error?.message || 'YouTube upload session could not start.');
      }
      const uploadUrl = start.headers.get('Location');
      if (!uploadUrl) throw new Error('YouTube did not return an upload session URL.');
      await new Promise<void>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open('PUT', uploadUrl);
        request.setRequestHeader('Content-Type', youtubeFile.type);
        request.upload.onprogress = event => {
          if (event.lengthComputable) setYoutubeUploadProgress(Math.round(event.loaded / event.total * 100));
        };
        request.onload = () => {
          if (request.status >= 200 && request.status < 300) {
            setYoutubeUploadProgress(100);
            resolve();
          } else {
            try {
              const payload = JSON.parse(request.responseText);
              reject(new Error(payload?.error?.message || 'YouTube rejected this video upload.'));
            } catch {
              reject(new Error('YouTube upload failed with status ' + request.status + '.'));
            }
          }
        };
        request.onerror = () => reject(new Error('Network error during YouTube upload. Check your connection and retry.'));
        request.onabort = () => reject(new Error('YouTube upload was cancelled.'));
        request.send(youtubeFile);
      });
      setNotice('वीडियो YouTube पर अपलोड हो गया। YouTube Studio में processing और visibility जाँचें।');
      setYoutubeFile(null);
      setYoutubeTitle('');
      setYoutubeDescription('');
      setYoutubeTags('');
      if (youtubeUploadRef.current) youtubeUploadRef.current.value = '';
    } catch (e: any) {
      setNotice(e?.message || 'YouTube upload पूरा नहीं हो सका।');
    } finally {
      setYoutubeUploadBusy(false);
    }
  }

  async function loadYouTubeAnalytics() {
    setAnalyticsBusy(true);
    try {
      const res = await api.get('/api/youtube/analytics');
      setYoutubeAnalytics(res.data);
    } catch (e: any) {
      setNotice(e?.response?.data?.error || e?.message || 'YouTube analytics load नहीं हुई।');
    } finally {
      setAnalyticsBusy(false);
    }
  }

    async function refreshYouTubeStatus() {
    try {
      const res = await api.get('/api/youtube/status');
      setYoutubeStatus(res.data);
    } catch (e: any) {
      setNotice(e?.message || 'Could not check YouTube connection.');
    }
  }

  async function generateScript() {
    if (!topic.trim()) return;
    setGenerating(true);
    setNotice('');
    try {
      const res = await api.post('/api/ai/script', { topic, language, format, duration });
      setScriptDraft(res.data.draft || 'No draft returned.');
      setSessionUsage(value => ({ ...value, scripts: value.scripts + 1 }));
      setNotice('AI script and production plan generated. Review facts before publishing.');
    } catch (e: any) {
      setNotice(aiErrorMessage(e, 'AI script generation failed. Please try again.'));
    } finally {
      setGenerating(false);
    }
  }

  async function generateSceneImage() {
    if (!topic.trim()) return;
    setImageGenerating(true);
    setNotice('');
    try {
      const res = await api.post('/api/ai/scene-image', { topic, format, language });
      setGeneratedImage('data:' + res.data.mimeType + ';base64,' + res.data.imageData);
      setSessionUsage(value => ({ ...value, images: value.images + 1 }));
      setAssets(v => [res.data.item, ...v]);
      setNotice('AI scene image generated and saved in your cloud library. This is a still image, not a rendered video.');
    } catch (e: any) {
      setNotice(aiErrorMessage(e, 'Scene image generation failed. Please try again.'));
    } finally {
      setImageGenerating(false);
    }
  }

  function makeCaptions() {
    if (!scriptDraft.trim()) {
      setNotice('पहले AI Video Studio में script बनाएं।');
      return;
    }
    const lines = scriptDraft
      .replace(/\r/g, '')
      .split(/\n+|(?<=[.!?।])\s+/)
      .map(line => line.trim())
      .filter(Boolean);
    setCaptionDraft(lines.map((line, index) => String(index + 1).padStart(2, '0') + '\n' + line).join('\n\n'));
    setNotice('Subtitle draft तैयार है। Publish करने से पहले timing और spelling जाँचें।');
  }

  function speakDraft() {
    if (!scriptDraft.trim()) {
      setNotice('पहले AI Video Studio में script बनाएं।');
      return;
    }
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setNotice('Speech preview is not supported by this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(scriptDraft);
    utterance.lang = language === 'English' ? 'en-IN' : 'hi-IN';
    utterance.rate = speechRate;
    utterance.pitch = speechPitch;
    const selectedVoice = availableVoices.find(voice => voice.voiceURI === selectedVoiceURI);
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.onend = () => setNotice('Voice preview finished.');
    utterance.onerror = () => setNotice('Voice preview could not be played on this device.');
    window.speechSynthesis.speak(utterance);
    setNotice('Playing your device voice preview. This does not create an audio file.');
  }

  async function translateScript() {
    if (!translationInput.trim()) {
      setNotice('Translate करने के लिए text लिखें या paste करें।');
      return;
    }
    setTranslationBusy(true);
    try {
      const res = await api.post('/api/ai/translate', { text: translationInput, targetLanguage: translationTarget });
      setTranslationOutput(res.data.translation || '');
      setNotice('Translation तैयार है। Publish करने से पहले नाम और तथ्य जाँचें।');
    } catch (e: any) {
      setNotice(aiErrorMessage(e, 'Translation service is unavailable.'));
    } finally {
      setTranslationBusy(false);
    }
  }

  async function createContentPlan() {
    if (!topic.trim()) {
      setNotice('पहले AI Video Studio में video topic भरें।');
      return;
    }
    setPlannerBusy(true);
    try {
      const res = await api.post('/api/ai/content-plan', { topic, language, format });
      setContentPlan(res.data.plan || '');
      setNotice('7-day content plan तैयार है। Calendar में dates review करें।');
    } catch (e: any) {
      setNotice(aiErrorMessage(e, 'Content plan could not be generated.'));
    } finally {
      setPlannerBusy(false);
    }
  }

  async function runMultiAgentWorkflow() {
    if (!topic.trim()) {
      setNotice('पहले AI Video Studio में video topic भरें।');
      return;
    }
    setAgentBusy(true);
    setAgentSummary('Script, scene और content-planning agents काम कर रहे हैं…');
    const results = await Promise.allSettled([
      api.post('/api/ai/script', { topic, language, format, duration }),
      api.post('/api/ai/scene-image', { topic, format, language }),
      api.post('/api/ai/content-plan', { topic, language, format }),
    ]);
    let completed = 0;
    if (results[0].status === 'fulfilled') {
      setScriptDraft(results[0].value.data.draft || '');
      setSessionUsage(value => ({ ...value, scripts: value.scripts + 1 }));
      completed++;
    }
    if (results[1].status === 'fulfilled') {
      const data = results[1].value.data;
      setGeneratedImage('data:' + data.mimeType + ';base64,' + data.imageData);
      setAssets(value => [data.item, ...value]);
      setSessionUsage(value => ({ ...value, images: value.images + 1 }));
      completed++;
    }
    if (results[2].status === 'fulfilled') {
      setContentPlan(results[2].value.data.plan || '');
      completed++;
    }
    const summary = completed + ' of 3 workflow stages completed.';
    setAgentSummary(summary);
    setNotice(completed === 3 ? 'Multi-agent workflow complete: script, scene image और content plan तैयार हैं।' : summary + ' कुछ provider requests असफल हुईं; ऊपर उपलब्ध results जाँचें।');
    setAgentBusy(false);
  }


  async function copyPluginHandoff(name: string, task: string) {
    const prompt = 'Use the connected ' + name + ' app for this task in ChatGPT.\\n\\nTask: ' + task + '\\n\\nReturn the completed result and any setup steps needed to bring it into Bharat AI Video Agent. Do not claim an external action succeeded unless it actually did.';
    try {
      await navigator.clipboard.writeText(prompt);
      setPluginActivity(items => ['Copied ' + name + ' task prompt · ' + new Date().toLocaleString(), ...items].slice(0,30));
      setNotice(name + ' का task prompt clipboard में copy हो गया। अब ChatGPT में उस App को चुनकर prompt paste करें।');
    } catch {
      setNotice('Clipboard access उपलब्ध नहीं है। Browser permission दें या prompt को manually copy करें।');
    }
  }

  async function loadSettings() {
    setSettingsBusy(true);
    try {
      const res = await api.get('/api/settings');
      const merged = { ...defaultSettings, theme, ...(res.data.settings || {}) };
      setSettingsData(merged);
      setSettingsRole(res.data.role === 'admin' ? 'admin' : 'user');
      setSettingsUpdatedAt(res.data.updatedAt || '');
      if (['dark', 'light'].includes(String(merged.theme))) setTheme(merged.theme as 'dark' | 'light');
      if (planNames.includes(String(merged.preferredPlan))) setPreferredPlan(String(merged.preferredPlan));
      if (res.data.role === 'admin') {
        const admin = await api.get('/api/admin/settings');
        setAdminSettingsData({ ...defaultAdminSettings, ...(admin.data.settings || {}) });
      }
      setSettingsLoaded(true);
    } catch (e: any) {
      setSettingsLoaded(false);
      setNotice(e?.response?.data?.error || e?.message || 'Cloud settings load नहीं हो सकीं।');
    } finally {
      setSettingsBusy(false);
    }
  }

  async function saveSettings() {
    setSettingsBusy(true);
    try {
      const payload = { ...settingsData, preferredPlan: planNames.includes(String(settingsData.preferredPlan)) ? settingsData.preferredPlan : 'Free' };
      const res = await api.put('/api/settings', { settings: payload });
      setSettingsData({ ...defaultSettings, ...(res.data.settings || payload) });
      setSettingsUpdatedAt(res.data.updatedAt || new Date().toISOString());
      if (payload.theme === 'dark' || payload.theme === 'light') setTheme(payload.theme);
      setPreferredPlan(String(payload.preferredPlan));
      setNotice('आपकी 15 Settings सुरक्षित रूप से Cloud में save हो गईं।');
    } catch (e: any) {
      setNotice(e?.response?.data?.error || e?.message || 'Cloud settings save नहीं हो सकीं।');
    } finally {
      setSettingsBusy(false);
    }
  }

  async function saveAdminSettings() {
    if (settingsRole !== 'admin') {
      setNotice('Admin permission आवश्यक है।');
      return;
    }
    setAdminSettingsBusy(true);
    try {
      const res = await api.put('/api/admin/settings', { settings: adminSettingsData });
      setAdminSettingsData({ ...defaultAdminSettings, ...(res.data.settings || {}) });
      setNotice('Admin controls Cloud में save हो गए।');
    } catch (e: any) {
      setNotice(e?.response?.data?.error || e?.message || 'Admin settings save नहीं हो सकीं।');
    } finally {
      setAdminSettingsBusy(false);
    }
  }

  async function runHealthCheck() {
    setSecurityBusy(true);
    try {
      const [security, integrations] = await Promise.all([
        api.get('/api/security/status'),
        api.get('/api/plugins/integration-status'),
      ]);
      setHealthReport({ security: security.data, configured: integrations.data.configured || [], checkedAt: new Date().toLocaleString() });
      setNotice('App health check पूरा हुआ। यह basic endpoint check है, full penetration test नहीं।');
    } catch (e: any) {
      setHealthReport({ error: e?.response?.data?.error || e?.message || 'Health check failed', checkedAt: new Date().toLocaleString() });
      setNotice('Health check में एक या अधिक endpoints उपलब्ध नहीं थे।');
    } finally {
      setSecurityBusy(false);
    }
  }

  function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildShotList() {
    if (!scriptDraft.trim()) {
      setNotice('पहले AI Video Studio में script बनाएं।');
      return;
    }
    const sceneMatches = scriptDraft.match(/^\s*(?:scene|दृश्य)\s*\d+[^\n]*/gim);
    const blocks = sceneMatches?.length
      ? sceneMatches.map((heading, index) => (index + 1) + '. ' + heading.trim())
      : scriptDraft.split(/\n\s*\n/).map((part, index) => (index + 1) + '. ' + part.trim().replace(/\s+/g, ' ')).filter(line => line.length > 3).slice(0, 12);
    setShotList(blocks.join('\n\n'));
    setNotice('Shot list तैयार है। हर scene के visual को रिकॉर्डिंग से पहले जाँचें।');
  }

  async function createThirtyDayPlan() {
    if (!topic.trim()) {
      setNotice('30-day plan के लिए पहले video topic भरें।');
      return;
    }
    setExtendedPlannerBusy(true);
    try {
      const res = await api.post('/api/ai/content-plan-30', { topic, language, format });
      setThirtyDayPlan(res.data.plan || '');
      setNotice('30-day content calendar तैयार है। Dates और factual claims review करें।');
    } catch (e: any) {
      setNotice(aiErrorMessage(e, '30-day content plan could not be generated.'));
    } finally {
      setExtendedPlannerBusy(false);
    }
  }

  async function generateSeoPack() {
    const source = scriptDraft.trim() || topic.trim();
    if (!source) {
      setNotice('SEO pack बनाने के लिए topic या script दें।');
      return;
    }
    setSeoBusy(true);
    try {
      const res = await api.post('/api/ai/seo-pack', { topic, script: source, language, format });
      setSeoPack(res.data.pack || '');
      setNotice('SEO pack तैयार है। Title और tags को अपने content के अनुसार जाँचें।');
    } catch (e: any) {
      setNotice(aiErrorMessage(e, 'SEO pack could not be generated.'));
    } finally {
      setSeoBusy(false);
    }
  }

  function exportSrt() {
    const source = captionDraft.trim() || scriptDraft.trim();
    if (!source) {
      setNotice('पहले Auto Subtitles से captions बनाएं।');
      return;
    }
    const normalizedSource = source.replace(/\r\n/g, '\n').trim();
    const entries = normalizedSource.split(/\n\s*\n/).map(block => block.split('\n').map(line => line.trim()).filter(Boolean).filter((line, index) => !(index === 0 && /^\d+$/.test(line))).join(' ')).filter(Boolean);
    if (!entries.length) {
      setNotice('SRT export के लिए subtitle lines नहीं मिलीं।');
      return;
    }
    const stamp = (seconds: number) => {
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const wholeSeconds = seconds % 60;
      return String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ':' + String(wholeSeconds).padStart(2, '0') + ',000';
    };
    const srt = entries.map((line, index) => (index + 1) + '\\n' + stamp(index * 4) + ' --> ' + stamp((index + 1) * 4) + '\\n' + line).join('\\n\\n');
    downloadTextFile('bharat-ai-subtitles.srt', srt, 'application/x-subrip;charset=utf-8');
    setNotice('SRT file तैयार है। Timing अनुमानित 4-second intervals है; editor में sync करें।');
  }

  function exportProductionPack() {
    const pack = {
      app: 'Bharat AI Video Agent',
      exportedAt: new Date().toISOString(),
      topic,
      language,
      format,
      duration,
      script: scriptDraft,
      subtitles: captionDraft,
      translation: translationOutput,
      sevenDayPlan: contentPlan,
      thirtyDayPlan,
      seoPack,
      shotList,
      note: 'This is a planning package. It does not contain a rendered MP4 or downloadable voice track.'
    };
    if (!topic.trim() && !scriptDraft.trim() && !contentPlan && !thirtyDayPlan) {
      setNotice('Production pack बनाने से पहले कोई script, topic या plan तैयार करें।');
      return;
    }
    downloadTextFile('bharat-ai-production-pack.json', JSON.stringify(pack, null, 2), 'application/json;charset=utf-8');
    setNotice('Production pack JSON export हो गया।');
  }

  function exportMediaManifest() {
    const manifest = assets.map(item => ({ id: item.id, name: item.name, filename: item.filename, kind: item.kind, status: item.status, size: item.size, createdAt: item.createdAt }));
    downloadTextFile('bharat-ai-media-manifest.json', JSON.stringify(manifest, null, 2), 'application/json;charset=utf-8');
    setNotice(manifest.length + ' cloud library records का manifest export हुआ। File contents इसमें शामिल नहीं हैं।');
  }

  async function runApiLatencyCheck() {
    setApiProbeBusy(true);
    const checks = [
      { name: 'Security status', path: '/api/security/status' },
      { name: 'Integration status', path: '/api/plugins/integration-status' },
      { name: 'YouTube status', path: '/api/youtube/status' },
      { name: 'Cloud settings', path: '/api/settings' },
    ];
    const results = await Promise.all(checks.map(async check => {
      const started = performance.now();
      try {
        await api.get(check.path);
        return { name: check.name, status: 'OK', durationMs: Math.round(performance.now() - started) };
      } catch (e: any) {
        return { name: check.name, status: String(e?.response?.status || 'Unavailable'), durationMs: Math.round(performance.now() - started) };
      }
    }));
    setApiProbeResults(results);
    setApiProbeBusy(false);
    setNotice('API latency check पूरा हुआ। यह endpoint response time है, provider billing या uptime guarantee नहीं।');
  }

  function buildWorkflowTemplate() {
    const presets: Record<string, string[]> = {
      'Shorts launch': ['Topic research and fact check', 'Hook and 30–45 second script', 'Vertical scene / shot list', 'Hindi voice preview', 'Captions and SRT timing review', 'Thumbnail and SEO metadata', 'Manual approval before publishing'],
      'Long tutorial': ['Learning goal and outline', 'Detailed chapter script', 'Screen / camera shot list', 'Voice and chapter markers', 'Captions and translation review', 'Thumbnail, description and chapters', 'Manual approval before publishing'],
      'Education explainer': ['Question and trusted sources', 'Simple explanation script', 'Examples and visual scene plan', 'Hindi narration preview', 'Subtitles and key terms', 'SEO title and thumbnail', 'Fact check and manual approval'],
    };
    setWorkflowChecklist(presets[workflowPreset].map((step, index) => (index + 1) + '. ' + step).join('\\n'));
    setNotice('Workflow template तैयार है। यह checklist है; external publishing अपने आप नहीं होगी।');
  }

  function exportHealthReport() {
    if (!healthReport) {
      setNotice('पहले AI App Health Monitor चलाएं।');
      return;
    }
    downloadTextFile('bharat-ai-health-report.json', JSON.stringify({ generatedAt: new Date().toISOString(), report: healthReport, apiLatency: apiProbeResults }, null, 2), 'application/json;charset=utf-8');
    setNotice('Health report JSON export हो गई। इसमें API secrets शामिल नहीं हैं।');
  }

  function downloadThumbnail() {
    if (!generatedImage) {
      setNotice('पहले Thumbnail Maker से AI scene image बनाएं।');
      return;
    }
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const context = canvas.getContext('2d');
      if (!context) { setNotice('Thumbnail canvas उपलब्ध नहीं है।'); return; }
      const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
      context.fillStyle = 'rgba(3, 8, 20, 0.66)';
      context.fillRect(0, 500, 1280, 220);
      context.fillStyle = '#ffffff';
      context.font = 'bold 58px Arial';
      const words = (thumbnailTitle.trim() || topic || 'Bharat AI Video').split(/\s+/);
      let line = '';
      let y = 590;
      for (const word of words) {
        const next = line ? line + ' ' + word : word;
        if (context.measureText(next).width > 1160 && line) {
          context.fillText(line, 60, y);
          line = word;
          y += 68;
        } else line = next;
      }
      if (line) context.fillText(line, 60, Math.min(y, 690));
      const link = document.createElement('a');
      link.download = 'bharat-ai-thumbnail.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      setNotice('Text overlay वाला 1280×720 thumbnail PNG तैयार है।');
    };
    image.onerror = () => setNotice('Generated image load नहीं हुई; thumbnail export नहीं हो सका।');
    image.src = generatedImage;
  }

  function previewMarkedClip() {
    const player = editorPlayerRef.current;
    const start = Math.max(0, Number(clipStart) || 0);
    const end = Number(clipEnd);
    if (!player || !Number.isFinite(end) || end <= start) {
      setNotice('Clip end time, start time से बड़ा होना चाहिए और video preview खुला होना चाहिए।');
      return;
    }
    player.currentTime = start;
    player.play().catch(() => setNotice('इस browser में video playback शुरू नहीं हो सका।'));
  }

  async function createProject() {
    if (!topic.trim()) return;
    setBusy(true);
    try {
      const res = await api.post('/api/projects', {
        name: topic.trim(),
        language,
        format,
        duration,
        status: 'Draft',
      });
      setProjects(v => [res.data.item, ...v]);
      setDraft(res.data.item);
      setNotice('Project created. Add your script and media in the studio.');
    } catch (e: any) {
      setNotice(e?.message || 'Project could not be created.');
    } finally {
      setBusy(false);
    }
  }

  async function refreshPluginConnections() {
    setPluginStatusBusy(true);
    try {
      const res = await api.get('/api/plugins/integration-status');
      setPluginCredentialStatus(res.data.configured || []);
      setPluginActivity(items => ['Credential status checked · ' + new Date().toLocaleString(), ...items].slice(0, 30));
      setNotice('Credential presence refreshed. This does not prove that a provider API connection works.');
    } catch (e: any) {
      setNotice(e?.response?.data?.error || 'Could not check integration credentials.');
    } finally {
      setPluginStatusBusy(false);
    }
  }

  async function loadSecurityCenter() {
    setSecurityBusy(true);
    try {
      const [status, logs] = await Promise.all([api.get('/api/security/status'), api.get('/api/security/logs')]);
      setSecurityStatus(status.data);
      setSecurityLogs(logs.data.items || []);
      setNotice('Security status refreshed.');
    } catch (e: any) {
      setNotice(e?.response?.data?.error || 'Security information could not be loaded.');
    } finally { setSecurityBusy(false); }
  }

  async function updatePluginSettings(plugin: Item, patch: Record<string, unknown>, activity: string) {
    try {
      const settings = { ...((plugin as any).settings || {}), ...patch };
      const res = await api.put('/api/plugins/' + plugin.id, { status: plugin.status, settings });
      setPlugins(items => items.map(item => item.id === plugin.id ? res.data.item : item));
      setPluginActivity(items => [plugin.name + ' · ' + activity + ' · ' + new Date().toLocaleString(), ...items].slice(0, 30));
      setNotice(plugin.name + ': ' + activity);
    } catch (e: any) {
      if ((e?.response?.status ?? e?.status) === 404) {
        setPlugins(items => items.filter(item => item.id !== plugin.id));
        setNotice('यह plugin record अब मौजूद नहीं है। पुरानी entry इस सूची से हटा दी गई है; Marketplace से दोबारा जोड़ें।');
      } else {
        setNotice(e?.response?.data?.error || 'Plugin settings could not be saved.');
      }
    }
  }

  async function addCatalogPlugin(plugin: { name: string; description: string; category: string; url: string }) {
    if (plugins.some(item => item.name.toLowerCase() === plugin.name.toLowerCase())) {
      setNotice(plugin.name + ' is already in your workspace.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.post('/api/plugins', {
        name: plugin.name,
        description: plugin.description + ' · ' + plugin.category + ' · Official setup: ' + plugin.url,
        status: 'Disabled',
        kind: 'catalog',
      });
      setPlugins(items => [res.data.item, ...items]);
      setNotice(plugin.name + ' added. Follow its official setup guide; this does not connect the service yet.');
    } catch (e: any) {
      setNotice(e?.response?.data?.error || e?.message || 'Integration could not be added.');
    } finally {
      setBusy(false);
    }
  }

  async function saveCustom(kind: 'plugin' | 'skill') {
    if (!itemName.trim()) return;
    setBusy(true);
    try {
      const res = await api.post(
        '/api/' + (kind === 'plugin' ? 'plugins' : 'skills'),
        {
          name: itemName.trim(),
          description: itemDescription.trim(),
          status: 'Disabled',
          kind: 'custom',
        }
      );
      if (kind === 'plugin') setPlugins(v => [res.data.item, ...v]);
      else setSkills(v => [res.data.item, ...v]);
      setShowAdd(null);
      setItemName('');
      setItemDescription('');
      setNotice(
        kind === 'plugin'
          ? 'Plugin entry added. Upload its ZIP package to attach the code.'
          : 'Skill added to your personal skill library.'
      );
    } catch (e: any) {
      setNotice(e?.message || 'Could not save item.');
    } finally {
      setBusy(false);
    }
  }

  async function uploadPackage() {
    if (!file) return;
    if (file.size > MAX_CLOUD_UPLOAD_BYTES) {
      setNotice(
        'ZIP packages must be 3.8 MiB or smaller for reliable cloud upload.'
      );
      return;
    }
    if (!file.name.toLowerCase().endsWith('.zip')) {
      setNotice('Choose a .zip package.');
      return;
    }
    setBusy(true);
    try {
      const base64 = await fileToBase64(file);
      const res = await api.post('/api/packages', {
        filename: file.name,
        contentBase64: base64,
        size: file.size,
        packageType: 'plugin-or-skill',
      });
      setAssets(v => [res.data.item, ...v]);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      setNotice(
        'ZIP stored in cloud storage. It is not executed or installed automatically; review its manifest and permissions before enabling.'
      );
    } catch (e: any) {
      setNotice(e?.message || 'Package upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function uploadVideo() {
    if (!localFiles.length) return;
    const f = localFiles[0];
    if (f.size > MAX_CLOUD_UPLOAD_BYTES) {
      setNotice(
        'Cloud upload limit is about 3.8 MiB per file in this version. Keep larger videos in phone storage for now.'
      );
      return;
    }
    setBusy(true);
    try {
      const contentBase64 = await fileToBase64(f);
      const res = await api.post('/api/assets', {
        filename: f.name,
        contentBase64,
        size: f.size,
        contentType: f.type || 'application/octet-stream',
      });
      setAssets(v => [res.data.item, ...v]);
      setNotice(
        'Video saved to cloud storage. A local copy remains on your phone.'
      );
      setLocalFiles([]);
      if (videoRef.current) videoRef.current.value = '';
    } catch (e: any) {
      setNotice(e?.message || 'Cloud save failed.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleItem(kind: 'plugins' | 'skills', item: Item) {
    const next = item.status === 'Enabled' ? 'Disabled' : 'Enabled';
    try {
      const res = await api.put('/api/' + kind + '/' + item.id, {
        status: next,
      });
      const update = (v: Item[]) =>
        v.map(x => (x.id === item.id ? res.data.item : x));
      if (kind === 'plugins') setPlugins(update);
      else setSkills(update);
      setNotice(
        next === 'Enabled'
          ? 'Enabled in the workspace. Review permissions before connecting external services.'
          : 'Disabled.'
      );
    } catch (e: any) {
      if ((e?.response?.status ?? e?.status) === 404) {
        if (kind === 'plugins') setPlugins(items => items.filter(x => x.id !== item.id));
        else setSkills(items => items.filter(x => x.id !== item.id));
        setNotice('यह entry अब मौजूद नहीं है। पुरानी सूची से हटा दी गई है।');
      } else {
        setNotice(e?.response?.data?.error || e?.message || 'Could not update status.');
      }
    }
  }

  async function removeItem(kind: 'plugins' | 'skills', item: Item) {
    if (!confirm('Remove ' + item.name + '?')) return;
    try {
      await api.delete('/api/' + kind + '/' + item.id);
      if (kind === 'plugins') setPlugins(v => v.filter(x => x.id !== item.id));
      else setSkills(v => v.filter(x => x.id !== item.id));
      setNotice('Removed.');
    } catch (e: any) {
      setNotice(e?.message || 'Could not remove item.');
    }
  }

  const nav = [
    ['overview', 'Overview', LayoutDashboard],
    ['studio', 'AI Video Studio', WandSparkles],
    ['tools', 'Creator Tools', Scissors],
    ['projects', 'Projects', FolderOpen],
    ['library', 'Video Library', Film],
    ['plugins', 'Plugin Marketplace', Puzzle],
    ['skills', 'Skills Manager', Sparkles],
    ['publishing', 'Social Publishing', Globe2],
    ['plans', 'Plans & Upgrade', Sparkles],
    ['settings', 'Settings', Settings],
  ] as const;
  const filteredAssets = useMemo(
    () =>
      assets.filter(a =>
        (a.filename || a.name || '').toLowerCase().includes(query.toLowerCase())
      ),
    [assets, query]
  );

  if (user === undefined)
    return (
      <div className="loading" role="status" aria-live="polite">
        <div className="brand-mark brand-image">
          <img src="/resources/bharat-ai-logo.png" alt="Bharat AI Video Agent logo" />
        </div>
        <span className="loading-spinner" aria-hidden="true" />
        <p>Loading Bharat AI workspace…</p>
        <small>Please wait while we securely open your workspace.</small>
      </div>
    );
  if (!user)
    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="brand-mark brand-image">
            <img src="/resources/bharat-ai-logo.png" alt="Bharat AI Video Agent logo" />
          </div>
          <p className="eyebrow">YOUR CREATIVE WORKSPACE</p>
          <h1>
            Bharat AI
            <br />
            <span>Video Agent</span>
          </h1>
          <p className="muted">
            Create bilingual videos, manage plugins and organize your media in
            one place.
          </p>
          <button
            className="primary full"
            disabled={signingIn}
            onClick={() => {
              setSigningIn(true);
              auth.signInWithRedirect().catch((e: any) => {
                setSigningIn(false);
                setNotice(e.message || 'Sign-in failed.');
              });
            }}
          >
            {signingIn && <span className="button-spinner" aria-hidden="true" />}
            {signingIn ? 'Opening secure sign-in…' : 'Continue with secure sign-in'}
          </button>
          <p className="tiny muted">
            Your projects and packages are kept in your private workspace.
          </p>
          {notice && <p className="notice">{notice}</p>}
        </div>
      </div>
    );

  const title = nav.find(n => n[0] === section)?.[1] || 'Overview';
  return (
    <div className="shell" data-theme={theme}>
      <aside className={'sidebar ' + (mobileMenu ? 'open' : '')}>
        <div className="brand">
          <div className="brand-mark brand-image">
            <img src="/resources/bharat-ai-logo.png" alt="Bharat AI Video Agent logo" />
          </div>
          <div>
            <b>Bharat AI</b>
            <small>VIDEO AGENT</small>
          </div>
          <button
            className="icon-btn close-menu"
            onClick={() => setMobileMenu(false)}
          >
            <X size={18} />
          </button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {nav.map(([id, label, Icon]) => (
            <button
              key={id}
              className={'nav-item ' + (section === id ? 'active' : '')}
              onClick={() => {
                setSection(id);
                setMobileMenu(false);
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === 'plugins' && plugins.length > 0 && (
                <i>{plugins.length}</i>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="storage-mini">
            <div className="storage-icon">
              <Cloud size={17} />
            </div>
            <div>
              <b>Cloud workspace</b>
              <small>{assets.length} stored files</small>
            </div>
          </div>
          <button
            className="nav-item"
            onClick={() => auth.signOut().then(() => setUser(null))}
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>
      {mobileMenu && (
        <div className="scrim" onClick={() => setMobileMenu(false)} />
      )}
      <main className="main">
        <header className="topbar">
          <button
            className="icon-btn menu-btn"
            onClick={() => setMobileMenu(true)}
          >
            <Menu />
          </button>
          <div>
            <span className="crumb">BHARAT AI /</span>
            <b>{title}</b>
          </div>
          <div className="top-actions">
            <span className="online-dot" />{' '}
            <span className="user-label">
              {user.name || user.email || 'My workspace'}
            </span>
            <button className="icon-btn" onClick={refresh} title="Refresh">
              <Activity size={18} />
            </button>
          </div>
        </header>
        <div className="content">
          {notice && (
            <div className="notice">
              <span>{notice}</span>
              <button onClick={() => setNotice('')}>
                <X size={15} />
              </button>
            </div>
          )}
          {section === 'overview' && (
            <>
              <div className="hero">
                <div>
                  <p className="eyebrow">CREATOR WORKSPACE</p>
                  <h1>
                    Your ideas.
                    <br />
                    <span>Ready for the world.</span>
                  </h1>
                  <p>
                    Create Hindi + English videos for YouTube, Instagram and
                    Facebook from one workspace.
                  </p>
                  <button
                    className="primary"
                    onClick={() => setSection('studio')}
                  >
                    <WandSparkles size={17} /> Create a video
                  </button>
                </div>
                <div className="hero-art">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="hero-core">
                    <Bot size={54} />
                    <span>AI</span>
                  </div>
                  <div className="float-icon f1">
                    <Youtube />
                  </div>
                  <div className="float-icon f2">
                    <Instagram />
                  </div>
                  <div className="float-icon f3">
                    <Facebook />
                  </div>
                </div>
              </div>
              <div className="stats">
                <Stat
                  icon={<Video />}
                  label="Projects"
                  value={projects.length}
                />
                <Stat
                  icon={<Puzzle />}
                  label="Plugins"
                  value={plugins.length}
                />
                <Stat
                  icon={<Sparkles />}
                  label="Skills"
                  value={skills.length}
                />
                <Stat
                  icon={<Cloud />}
                  label="Cloud files"
                  value={assets.length}
                />
              </div>
              <div className="section-head">
                <div>
                  <p className="eyebrow">GET STARTED</p>
                  <h2>Your creative toolkit</h2>
                </div>
              </div>
              <div className="quick-grid">
                <Quick
                  icon={<WandSparkles />}
                  title="AI Video Studio"
                  text="Start a Shorts, Reel or long-form project."
                  onClick={() => setSection('studio')}
                />
                <Quick
                  icon={<PackagePlus />}
                  title="Add a plugin"
                  text="Upload and manage your extensions."
                  onClick={() => setSection('plugins')}
                />
                <Quick
                  icon={<Sparkles />}
                  title="Custom skills"
                  text="Build reusable instructions for your agent."
                  onClick={() => setSection('skills')}
                />
                <Quick
                  icon={<HardDrive />}
                  title="Media library"
                  text="Keep local and cloud media organized."
                  onClick={() => setSection('library')}
                />
              </div>
              <div className="section-head">
                <div>
                  <p className="eyebrow">PUBLISHING CHANNELS</p>
                  <h2>One workflow, three platforms</h2>
                </div>
              </div>
              <div className="platform-row">
                <Platform
                  icon={<Youtube />}
                  name="YouTube"
                  detail="Shorts and long videos"
                />
                <Platform
                  icon={<Instagram />}
                  name="Instagram"
                  detail="Reels for eligible accounts"
                />
                <Platform
                  icon={<Facebook />}
                  name="Facebook"
                  detail="Pages and Reels"
                />
              </div>
            </>
          )}
          {section === 'studio' && (
            <>
              <div className="page-heading">
                <p className="eyebrow">MAKE SOMETHING GREAT</p>
                <h1>AI Video Studio</h1>
                <p>
                  Generate a bilingual script, scene plan, voiceover text and captions with the built-in AI.
                </p>
              </div>
              <div className="panel form-panel">
                <label>What is your video about?</label>
                <textarea
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  placeholder="Example: 5 amazing facts about space… / अंतरिक्ष के 5 रोचक तथ्य…"
                  rows={4}
                />
                <div className="form-grid">
                  <div>
                    <label>Language</label>
                    <select
                      value={language}
                      onChange={e => setLanguage(e.target.value)}
                    >
                      <option>Hindi + English</option>
                      <option>Hindi</option>
                      <option>English</option>
                    </select>
                  </div>
                  <div>
                    <label>Video format</label>
                    <select
                      value={format}
                      onChange={e => setFormat(e.target.value)}
                    >
                      <option>Shorts / Reels</option>
                      <option>YouTube long video</option>
                      <option>Facebook video</option>
                    </select>
                  </div>
                  <div>
                    <label>Target duration</label>
                    <select
                      value={duration}
                      onChange={e => setDuration(e.target.value)}
                    >
                      <option>30 seconds</option>
                      <option>45 seconds</option>
                      <option>60 seconds</option>
                      <option>5 minutes</option>
                      <option>8 minutes</option>
                      <option>15 minutes</option>
                    </select>
                  </div>
                </div>
                <div className="studio-actions">
                  <button className="primary" disabled={!topic.trim() || generating} onClick={generateScript}>
                    <WandSparkles size={17} /> {generating ? 'Generating…' : 'Generate AI script'}
                  </button>
                  <button className="secondary" disabled={!topic.trim() || busy} onClick={createProject}>
                    <Plus size={17} /> Save project
                  </button>
                </div>
                {scriptDraft && <div className="generated-draft">
                  <div className="draft-heading"><b><Sparkles size={17}/> AI video production draft</b><button className="secondary small" onClick={() => navigator.clipboard?.writeText(scriptDraft).then(() => setNotice('Draft copied.')).catch(() => setNotice('Copy is unavailable in this browser.'))}>Copy draft</button></div>
                  <pre>{scriptDraft}</pre>
                  <div className="studio-actions">
                    <button className="secondary" onClick={speakDraft}><Mic2 size={16} /> Listen to voice preview</button>
                    <button className="secondary" disabled={imageGenerating} onClick={generateSceneImage}><ImageIcon size={16} /> {imageGenerating ? 'Generating image…' : 'Generate AI scene image'}</button>
                    <button className="secondary" onClick={() => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); setNotice('Voice preview stopped.'); }}>Stop voice</button>
                  </div>
                  <p className="tiny muted">Voice preview uses your device's built-in speech engine; it does not export an audio file. Scene generation creates a still image, not an MP4. Full AI video rendering and downloadable TTS audio require a connected video/voice provider.</p>
                  {generatedImage && <div className="generated-draft"><img src={generatedImage} alt="AI-generated video scene" style={{ width: '100%', maxWidth: 720, borderRadius: 12 }} /><a className="secondary small" href={generatedImage} download="bharat-ai-scene.png">Download scene image</a></div>}
                </div>}
              </div>
              <div className="info-grid">
                <Info
                  icon={<FileText />}
                  title="Script & storyboard"
                  text="Store the brief and build a bilingual script workflow."
                />
                <Info
                  icon={<Mic2 />}
                  title="Voice & subtitles"
                  text="Prepare voiceover and caption tasks for provider plugins."
                />
                <Info
                  icon={<ImageIcon />}
                  title="Visual generation"
                  text="Connect image and video providers when credentials are ready."
                />
              </div>
            </>
          )}
          {section === 'tools' && (
            <>
              <div className="page-heading">
                <p className="eyebrow">CREATOR CONTROL CENTER</p>
                <h1>Creator Tools</h1>
                <p>दस उपयोगी टूल्स एक जगह। कुछ टूल मौजूदा AI और publishing integrations का उपयोग करते हैं।</p>
              </div>
              <div className="creator-tools-grid">
                <div className="creator-tool-card">
                  <div className="creator-tool-icon"><Scissors /></div>
                  <b>1. Smart Video Editor</b>
                  <p>फोन से वीडियो चुनें और यहीं local preview चलाएं। यह अभी export या permanent trim नहीं करता।</p>
                  <input type="file" accept="video/*" onChange={event => {
                    const selected = event.target.files?.[0];
                    if (!selected) return;
                    if (!selected.type.startsWith('video/')) {
                      setNotice('कृपया video file चुनें।');
                      event.target.value = '';
                      return;
                    }
                    if (editorPreviewUrl) URL.revokeObjectURL(editorPreviewUrl);
                    setEditorFileName(selected.name);
                    setEditorPreviewUrl(URL.createObjectURL(selected));
                  }} />
                  {editorFileName && <small className="muted">{editorFileName}</small>}
                  {editorPreviewUrl && <video ref={editorPlayerRef} className="local-video-preview" src={editorPreviewUrl} controls playsInline onTimeUpdate={event => { const end = Number(clipEnd); if (Number.isFinite(end) && end > Number(clipStart) && event.currentTarget.currentTime >= end) event.currentTarget.pause(); }} />}
                </div>
                <div className="creator-tool-card">
                  <div className="creator-tool-icon"><Volume2 /></div>
                  <b>2. AI Voice Studio</b>
                  <p>मौजूदा script का device voice preview सुनें। Downloadable voice file के लिए voice provider चाहिए।</p>
                  <button className="secondary small" disabled={!scriptDraft.trim()} onClick={speakDraft}>Listen to voice preview</button>
                </div>
                <div className="creator-tool-card">
                  <div className="creator-tool-icon"><Captions /></div>
                  <b>3. Auto Subtitles</b>
                  <p>Script को subtitle lines में बदलें और text कॉपी करें। यह अभी word-level timestamps नहीं बनाता।</p>
                  <button className="secondary small" disabled={!scriptDraft.trim()} onClick={makeCaptions}>Generate subtitles</button>
                  {captionDraft && <><pre className="caption-preview">{captionDraft}</pre><button className="secondary small" onClick={() => navigator.clipboard?.writeText(captionDraft).then(() => setNotice('Subtitle text copied.')).catch(() => setNotice('Copy is unavailable in this browser.'))}>Copy subtitles</button></>}
                </div>
                <div className="creator-tool-card">
                  <div className="creator-tool-icon"><ImageIcon /></div>
                  <b>4. Thumbnail Maker</b>
                  <p>Video topic से AI scene image बनाएं। यह thumbnail concept है, final text overlay नहीं।</p>
                  <button className="secondary small" disabled={!topic.trim() || imageGenerating} onClick={generateSceneImage}>{imageGenerating ? 'Generating…' : 'Generate thumbnail scene'}</button>
                  {generatedImage && <img className="tool-thumbnail-preview" src={generatedImage} alt="Generated thumbnail scene" />}
                </div>
                <button className="creator-tool-card tool-card-button" onClick={() => setSection('publishing')}>
                  <div className="creator-tool-icon"><CalendarDays /></div><b>5. Social Media Calendar</b><p>मौजूदा approval calendar में YouTube, Instagram और Facebook posts की योजना बनाएं।</p><span>Open publishing calendar →</span>
                </button>
                <button className="creator-tool-card tool-card-button" onClick={() => { setSection('settings'); loadSecurityCenter(); }}>
                  <div className="creator-tool-icon"><ShieldCheck /></div><b>6. Advanced Security Center</b><p>Account protection flags और हाल की security events देखें। यह पूर्ण penetration test नहीं है।</p><span>Run security check →</span>
                </button>
                <div className="creator-tool-card">
                  <div className="creator-tool-icon"><Gauge /></div><b>7. API Usage Monitor</b><p>इस device पर दर्ज AI generation activity। यह provider billing या server-wide API usage नहीं है।</p>
                  <div className="usage-mini-grid"><div><strong>{sessionUsage.scripts}</strong><small>Script generations</small></div><div><strong>{sessionUsage.images}</strong><small>Image generations</small></div></div>
                  <button className="secondary small" onClick={() => setSessionUsage({ scripts: 0, images: 0 })}>Reset local counters</button>
                </div>
                <button className="creator-tool-card tool-card-button" onClick={() => { setPluginManagerTab('intelligence'); setSection('plugins'); }}>
                  <div className="creator-tool-icon"><Workflow /></div><b>8. AI Workflow Builder</b><p>मौजूदा Plugin Intelligence में script, scene और voice workflow steps चुनें।</p><span>Open workflow builder →</span>
                </button>
                <button className="creator-tool-card tool-card-button" onClick={() => setSection('library')}>
                  <div className="creator-tool-icon"><HardDrive /></div><b>9. Smart Cloud Storage</b><p>अपनी private media library खोलें और saved assets व्यवस्थित करें।</p><span>Open video library →</span>
                </button>
                <button className="creator-tool-card tool-card-button" onClick={() => { setSection('publishing'); if (youtubeStatus.connected) loadYouTubeAnalytics(); }}>
                  <div className="creator-tool-icon"><ChartNoAxesCombined /></div><b>10. Video Analytics</b><p>Connected YouTube channel के उपलब्ध views, subscribers और video count देखें।</p><span>Open channel analytics →</span>
                </button>
              </div>
              <div className="section-head"><div><p className="eyebrow">VERSION 5.0</p><h2>AI Creator Pro — 10 नए मॉड्यूल</h2></div><span className="status-pill">New tools</span></div>
              <div className="creator-tools-grid v5-tools-grid">
                <div className="creator-tool-card"><div className="creator-tool-icon"><WandSparkles /></div><b>11. Text-to-Video Blueprint</b><p>एक topic से AI script और scene image तैयार करें। यह production package है; MP4 rendering provider अभी connect नहीं है।</p><button className="secondary small" disabled={!topic.trim() || generating || imageGenerating} onClick={() => { generateScript(); generateSceneImage(); }}>Build video blueprint</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Volume2 /></div><b>12. Voice Studio Pro</b><p>Device speech voice का preview और बोलने की speed सेट करें। Audio file download के लिए external TTS provider चाहिए।</p><label>Voice speed: {speechRate.toFixed(2)}×</label><input type="range" min="0.7" max="1.3" step="0.05" value={speechRate} onChange={event => setSpeechRate(Number(event.target.value))} /><button className="secondary small" disabled={!scriptDraft.trim()} onClick={speakDraft}>Play voice preview</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Scissors /></div><b>13. Advanced Video Editor</b><p>Local video में start/end markers लगाकर चुना हुआ हिस्सा preview करें। इस build में trimmed MP4 export उपलब्ध नहीं है।</p><div className="form-grid"><label>Start (sec)<input type="number" min="0" value={clipStart} onChange={event => setClipStart(event.target.value)} /></label><label>End (sec)<input type="number" min="0" value={clipEnd} onChange={event => setClipEnd(event.target.value)} /></label></div><button className="secondary small" disabled={!editorPreviewUrl} onClick={previewMarkedClip}>Preview marked clip</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Globe2 /></div><b>14. AI Video Translator</b><p>Script या captions को चुनी हुई भाषा में AI से translate करें।</p><textarea rows={3} value={translationInput} onChange={event => setTranslationInput(event.target.value)} placeholder="Paste script or captions…" /><select value={translationTarget} onChange={event => setTranslationTarget(event.target.value)}><option>Hindi</option><option>English</option><option>Hinglish</option><option>Spanish</option><option>French</option><option>Arabic</option></select><button className="secondary small" disabled={translationBusy || !translationInput.trim()} onClick={translateScript}>{translationBusy ? 'Translating…' : 'Translate script'}</button>{translationOutput && <><pre className="caption-preview">{translationOutput}</pre><button className="secondary small" onClick={() => navigator.clipboard?.writeText(translationOutput).then(() => setNotice('Translated text copied.')).catch(() => setNotice('Clipboard is unavailable.'))}>Copy translation</button></>}</div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><ImageIcon /></div><b>15. Thumbnail Maker Pro</b><p>Generated scene पर अपना title लगाकर 1280×720 PNG export करें।</p><input value={thumbnailTitle} onChange={event => setThumbnailTitle(event.target.value)} maxLength={90} placeholder="Thumbnail headline" /><button className="secondary small" disabled={!generatedImage} onClick={downloadThumbnail}>Export thumbnail PNG</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><ChartNoAxesCombined /></div><b>16. Creator Analytics Pro</b><p>इस device की generation activity और connected YouTube channel metrics देखें।</p><div className="usage-mini-grid"><div><strong>{sessionUsage.scripts}</strong><small>Local scripts</small></div><div><strong>{sessionUsage.images}</strong><small>Local images</small></div></div>{youtubeAnalytics && <small className="muted">YouTube views: {Number(youtubeAnalytics.views).toLocaleString()} · Subscribers: {Number(youtubeAnalytics.subscribers).toLocaleString()}</small>}<button className="secondary small" disabled={!youtubeStatus.connected || analyticsBusy} onClick={loadYouTubeAnalytics}>{analyticsBusy ? 'Loading…' : 'Refresh YouTube analytics'}</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><CalendarDays /></div><b>17. Auto Content Planner</b><p>आपके topic पर AI से 7-day content calendar और publishing ideas बनवाएं।</p><button className="secondary small" disabled={plannerBusy || !topic.trim()} onClick={createContentPlan}>{plannerBusy ? 'Planning…' : 'Generate 7-day plan'}</button>{contentPlan && <pre className="caption-preview">{contentPlan}</pre>}<button className="secondary small" onClick={() => setSection('publishing')}>Open publishing calendar</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Workflow /></div><b>18. Multi-Agent AI Workflow</b><p>Script, scene-image और content-planning requests को एक साथ चलाकर results जोड़ें।</p><button className="secondary small" disabled={agentBusy || !topic.trim()} onClick={runMultiAgentWorkflow}>{agentBusy ? 'Agents working…' : 'Run 3-agent workflow'}</button>{agentSummary && <small className="muted">{agentSummary}</small>}</div>
                <button className="creator-tool-card tool-card-button" onClick={() => setSection('library')}><div className="creator-tool-icon"><HardDrive /></div><b>19. Cloud Storage Pro</b><p>{assets.length} cloud library items. Phone files stay local until you choose to upload.</p><span>Manage media library →</span></button>
                <div className="creator-tool-card"><div className="creator-tool-icon"><ShieldCheck /></div><b>20. AI App Health Monitor</b><p>Security status और configured integration names का basic endpoint check चलाएं।</p><button className="secondary small" disabled={securityBusy} onClick={runHealthCheck}>{securityBusy ? 'Checking…' : 'Run app health check'}</button>{healthReport && <pre className="caption-preview">{healthReport.error || ('Checked: ' + healthReport.checkedAt + '\nConfigured integrations: ' + healthReport.configured.length + '\nSecurity flags: ' + Object.values(healthReport.security || {}).filter(Boolean).length)}</pre>}</div>
              </div>
              <div className="section-head"><div><p className="eyebrow">VERSION 6.0</p><h2>Creator Automation & Export Suite</h2></div><span className="status-pill">10 upgrades</span></div>
              <div className="creator-tools-grid v5-tools-grid">
                <div className="creator-tool-card"><div className="creator-tool-icon"><Archive /></div><b>21. One-click Production Pack</b><p>Script, captions, translations, shot list, SEO और calendar plans को एक JSON project pack में export करें।</p><button className="secondary small" onClick={exportProductionPack}>Export production pack</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Film /></div><b>22. Scene Shot-list Builder</b><p>AI script से scene headings या paragraph-wise recording checklist बनाएं।</p><button className="secondary small" disabled={!scriptDraft.trim()} onClick={buildShotList}>Build shot list</button>{shotList && <><pre className="caption-preview">{shotList}</pre><button className="secondary small" onClick={() => downloadTextFile('bharat-ai-shot-list.txt', shotList)}>Download shot list</button></>}</div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Mic2 /></div><b>23. Voice Picker & Pitch</b><p>इस device/browser में उपलब्ध speech voices चुनें। Voice availability device पर निर्भर है।</p><button className="secondary small" onClick={() => setAvailableVoices(window.speechSynthesis?.getVoices?.() || [])}>Refresh device voices</button><select value={selectedVoiceURI} onChange={event => setSelectedVoiceURI(event.target.value)}><option value="">Default device voice</option>{availableVoices.map(voice => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} · {voice.lang}</option>)}</select><label>Pitch: {speechPitch.toFixed(1)}</label><input type="range" min="0.7" max="1.5" step="0.1" value={speechPitch} onChange={event => setSpeechPitch(Number(event.target.value))} /><button className="secondary small" disabled={!scriptDraft.trim()} onClick={speakDraft}>Preview selected voice</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><CalendarDays /></div><b>24. 30-Day Content Planner</b><p>मौजूदा 7-day planner से अलग, एक महीने का daily content calendar बनाएं।</p><button className="secondary small" disabled={extendedPlannerBusy || !topic.trim()} onClick={createThirtyDayPlan}>{extendedPlannerBusy ? 'Building 30-day plan…' : 'Generate 30-day plan'}</button>{thirtyDayPlan && <><pre className="caption-preview">{thirtyDayPlan}</pre><button className="secondary small" onClick={() => downloadTextFile('bharat-ai-30-day-plan.txt', thirtyDayPlan)}>Download 30-day plan</button></>}</div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Captions /></div><b>25. Subtitle SRT Export</b><p>Subtitle draft को SRT file में बदलें। Timing अनुमानित है और final sync editor में करना होगा।</p><button className="secondary small" disabled={!captionDraft.trim() && !scriptDraft.trim()} onClick={exportSrt}>Export .SRT file</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Gauge /></div><b>26. API Latency Monitor</b><p>मुख्य authenticated endpoints का response time और status जाँचें।</p><button className="secondary small" disabled={apiProbeBusy} onClick={runApiLatencyCheck}>{apiProbeBusy ? 'Checking endpoints…' : 'Run latency check'}</button>{apiProbeResults.map(result => <small key={result.name} className="muted">{result.name}: {result.status} · {result.durationMs} ms</small>)}</div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Search /></div><b>27. AI SEO Pack Generator</b><p>Topic और script से platform-ready title ideas, description, keywords और hashtags बनाएं।</p><button className="secondary small" disabled={seoBusy || (!topic.trim() && !scriptDraft.trim())} onClick={generateSeoPack}>{seoBusy ? 'Generating SEO…' : 'Generate SEO pack'}</button>{seoPack && <><pre className="caption-preview">{seoPack}</pre><button className="secondary small" onClick={() => downloadTextFile('bharat-ai-seo-pack.txt', seoPack)}>Download SEO pack</button></>}</div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><Workflow /></div><b>28. Workflow Templates</b><p>Shorts, Long tutorial और Education explainer के लिए reusable production checklist।</p><select value={workflowPreset} onChange={event => setWorkflowPreset(event.target.value)}><option>Shorts launch</option><option>Long tutorial</option><option>Education explainer</option></select><button className="secondary small" onClick={buildWorkflowTemplate}>Build workflow checklist</button>{workflowChecklist && <pre className="caption-preview">{workflowChecklist}</pre>}</div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><HardDrive /></div><b>29. Media Manifest Export</b><p>Cloud library के file names, types, sizes और dates की inventory export करें; media bytes नहीं।</p><button className="secondary small" onClick={exportMediaManifest}>Export library manifest ({assets.length})</button></div>
                <div className="creator-tool-card"><div className="creator-tool-icon"><ShieldCheck /></div><b>30. Downloadable Health Report</b><p>Security/integration check और API latency results की JSON report export करें। इसमें secrets नहीं आते।</p><button className="secondary small" disabled={!healthReport} onClick={exportHealthReport}>Download health report</button><button className="secondary small" disabled={securityBusy} onClick={runHealthCheck}>Run health check</button></div>
              </div>
              <div className="notice warning">ध्यान दें: ये 10 Version 6.0 upgrades मौजूदा tools को बढ़ाते हैं। SRT timing अनुमानित है; voice preview browser/device पर निर्भर है; 30-day और SEO generation के लिए AI service उपलब्ध होना चाहिए। Production pack और media manifest planning/metadata exports हैं—इनसे MP4 render या media files bundle नहीं बनता।</div>
            </>
          )}
          {section === 'projects' && (
            <>
              <div className="page-heading row-heading">
                <div>
                  <p className="eyebrow">YOUR WORK</p>
                  <h1>Projects</h1>
                  <p>Video briefs saved to your account.</p>
                </div>
                <button
                  className="primary"
                  onClick={() => setSection('studio')}
                >
                  <Plus size={17} /> New project
                </button>
              </div>
              <div className="list-panel">
                {projects.length ? (
                  projects.map(p => (
                    <div className="list-row" key={p.id}>
                      <div className="list-icon">
                        <Film />
                      </div>
                      <div className="grow">
                        <b>{p.name}</b>
                        <small>
                          {p.format} · {p.language} · {p.duration}
                        </small>
                      </div>
                      <span className="status-pill">{p.status || 'Draft'}</span>
                    </div>
                  ))
                ) : (
                  <Empty
                    title="No projects yet"
                    text="Create your first video brief in AI Video Studio."
                  />
                )}
              </div>
            </>
          )}
          {section === 'plugins' && (
            <>
              <div className="page-heading row-heading">
                <div>
                  <p className="eyebrow">EXTEND YOUR AGENT</p>
                  <h1>Plugin Marketplace</h1>
                  <p>
                    Browse integrations, add tools to your workspace and follow official setup guides. Uploaded code is never run automatically.
                  </p>
                </div>
                <button
                  className="primary"
                  onClick={() => {
                    setShowAdd('plugin');
                    setItemName('');
                    setItemDescription('');
                  }}
                >
                  <Plus size={17} /> Add plugin
                </button>
              </div>
              <div className="plugin-dashboard">
                <div className="plugin-metric"><b>{plugins.length}</b><span>Added to workspace</span></div>
                <div className="plugin-metric"><b>{plugins.filter(p => p.status === 'Enabled').length}</b><span>Enabled entries</span></div>
                <div className="plugin-metric"><b>{plugins.filter(p => p.kind === 'catalog').length}</b><span>Marketplace items</span></div>
              </div>
              <section className="plugin-handoff">
                <div className="plugin-manager-head">
                  <div><p className="eyebrow">CHATGPT APP HANDOFF</p><h2>Your connected Apps</h2><p>Copy a task prompt for an App from your ChatGPT Plugins list, then run it in ChatGPT. These manual handoffs do not expose API keys or pretend this website can call ChatGPT Apps directly.</p></div>
                  <span className="status-pill">18 Apps</span>
                </div>
                <div className="plugin-handoff-grid">
                  {[
                    {name:'App Builder for Mobile & Web',task:'Create a mobile-first feature specification and implementation plan for the selected Bharat AI Video Agent feature.'},
                    {name:'AppDeploy',task:'Review the Bharat AI Video Agent deployment plan, identify deployment risks, and provide a QA checklist. Do not deploy without explicit approval.',url:'https://appdeploy.ai/'},
                    {name:'Canva',task:'Create a matching thumbnail and social media creative brief for the current video topic, including layout, text hierarchy and brand colors.',url:'https://www.canva.com/'},
                    {name:'Coder: Websites, Apps & Agents',task:'Review the requested app feature and prepare production-ready code changes with tests and a clear integration guide.',url:'https://coder.com/'},
                    {name:'DaoSearch',task:'Research relevant Chinese web novels by genre and tags, and return a short sourced discovery list.'},
                    {name:'Gmail',task:'Find relevant project emails and summarize action items. Do not send, delete or modify emails without my confirmation.',url:'https://mail.google.com/'},
                    {name:'Harakah Arabic Motion',task:'Prepare Arabic motion-graphics text and animation code with correct right-to-left shaping.'},
                    {name:'HeyGen',task:'Create a short video production brief from the current script, with scenes, narration, pacing and visual direction.',url:'https://www.heygen.com/'},
                    {name:'HTML Code Generator',task:'Generate accessible responsive HTML, CSS and JavaScript for the requested Bharat AI Video Agent UI component.'},
                    {name:'HyperFrames by HeyGen',task:'Prepare a motion-graphics sequence plan with frame timing, transitions and captions for the current video.'},
                    {name:'Mobile App Builder',task:'Turn the requested feature into a mobile app screen plan with navigation, states and responsive behavior.'},
                    {name:'Noemi',task:'Draft a professional project update for the Bharat AI Video Agent profile. Do not publish it without approval.'},
                    {name:'Plugin Management',task:'Review the app integration list and recommend the minimum permissions required for each integration.'},
                    {name:'TDengine IDMP',task:'Design a telemetry schema and dashboard plan for app performance metrics; do not connect to production data.'},
                    {name:'vidIQ',task:'Analyze the video topic and propose YouTube keywords, title ideas, tags and audience positioning.',url:'https://vidiq.com/'},
                    {name:'Website Builder (App)',task:'Create a responsive landing-page structure and copy for Bharat AI Video Agent.'},
                    {name:'Website Builder (Web)',task:'Review the current website and propose responsive layout, accessibility and conversion improvements.'},
                    {name:'ZzzOps',task:'Convert the requested app improvements into a prioritized engineering goal list with dependencies and acceptance criteria.'}
                  ].map(app => <article className="plugin-handoff-card" key={app.name}>
                    <div><b>{app.name}</b><small>{app.url ? 'Official service shortcut available' : 'Use from your connected ChatGPT Apps list'}</small></div>
                    <div className="plugin-handoff-actions">
                      <button className="primary small" onClick={() => copyPluginHandoff(app.name, app.task)}>Copy task prompt</button>
                      {app.url && <a className="secondary small" href={app.url} target="_blank" rel="noreferrer">Open service</a>}
                    </div>
                  </article>)}
                </div>
                <p className="tiny muted">Direct in-app execution requires each provider to supply an API/OAuth integration and permissions. Website shortcuts and copied prompts are the available handoff actions.</p>
              </section>
              <div className="plugin-manager">
                <div className="plugin-manager-head"><div><p className="eyebrow">PLUGIN CONTROL CENTER</p><h2>Smart Plugin Manager 3.0</h2><p>Manage credentials, permissions, activity, workflows and updates.</p></div><span className="status-pill">7 tools</span></div>
                <div className="plugin-manager-tabs">
                  {(['connections','permissions','activity','automation','updates','intelligence'] as const).map(tab => <button key={tab} className={pluginManagerTab === tab ? 'active' : ''} onClick={() => setPluginManagerTab(tab)}>{({connections:'Connect & API Keys',permissions:'Permissions',activity:'Activity Logs',automation:'Automation',updates:'Updates',intelligence:'Plugin Intelligence'} as any)[tab]}</button>)}
                </div>
                {pluginManagerTab === 'connections' && <div className="plugin-manager-panel">
                  <div className="plugin-manager-row"><div><b>Secure API credential status</b><small>Only credential names and presence are checked. Secret values never appear here.</small></div><button className="secondary small" disabled={pluginStatusBusy} onClick={refreshPluginConnections}>{pluginStatusBusy ? 'Checking…' : 'Check credentials'}</button></div>
                  <div className="credential-status-grid">{['CANVA_API_KEY','RUNWAY_API_KEY','HIGGSFIELD_API_KEY','YOUTUBE_CLIENT_ID','INSTAGRAM_ACCESS_TOKEN','FACEBOOK_PAGE_ACCESS_TOKEN','FIGMA_ACCESS_TOKEN','ELEVENLABS_API_KEY','GOOGLE_DRIVE_CLIENT_ID'].map(name => <div key={name}><span>{name.replaceAll('_',' ')}</span><b className={pluginCredentialStatus.includes(name) ? 'connected' : ''}>{pluginCredentialStatus.includes(name) ? 'Configured' : 'Not configured'}</b></div>)}</div>
                  <p className="tiny muted">Add credentials using the secure AppDeploy secret-entry form. Provider-specific OAuth scopes and API permissions are still required.</p>
                </div>}
                {pluginManagerTab === 'permissions' && <div className="plugin-manager-panel">
                  {plugins.length ? plugins.map(plugin => <div className="plugin-manager-row" key={plugin.id}><div><b>{plugin.name}</b><small>Allow this integration to be selected by your workflow.</small></div><button className={'toggle ' + ((plugin as any).settings?.allowed ? 'on' : '')} onClick={() => updatePluginSettings(plugin,{allowed:!((plugin as any).settings?.allowed)},((plugin as any).settings?.allowed ? 'Permission disabled' : 'Permission enabled'))}>{(plugin as any).settings?.allowed ? 'Allowed' : 'Blocked'}</button></div>) : <Empty title="No plugins added" text="Add integrations from Discover first."/>}
                </div>}
                {pluginManagerTab === 'activity' && <div className="plugin-manager-panel"><p className="tiny muted">Recent actions in this browser session.</p>{pluginActivity.length ? pluginActivity.map((entry,index) => <div className="plugin-log-row" key={index}><Clock3 size={14}/><span>{entry}</span></div>) : <Empty title="No activity yet" text="Credential checks and permission changes will appear here during this session."/>}</div>}
                {pluginManagerTab === 'automation' && <div className="plugin-manager-panel">
                  <label>Workflow name</label><input value={pluginAutomationTarget} onChange={e => setPluginAutomationTarget(e.target.value)} placeholder="Video workflow"/>
                  <div className="plugin-manager-row"><div><b>Enable workflow template</b><small>Save a workflow template for manual execution. Background jobs and third-party API calls do not run automatically.</small></div><button className={'toggle ' + (pluginAutomation ? 'on' : '')} onClick={() => setPluginAutomation(value => !value)}>{pluginAutomation ? 'On' : 'Off'}</button></div>
                  <button className="primary small" disabled={!pluginAutomationTarget.trim()} onClick={() => { setPluginActivity(items => ['Workflow template saved: ' + pluginAutomationTarget + ' · ' + new Date().toLocaleString(), ...items].slice(0,30)); setNotice('Workflow template saved in this session. Background automation is not enabled.'); }}>Save workflow template</button>
                </div>}
                {pluginManagerTab === 'updates' && <div className="plugin-manager-panel"><div className="plugin-manager-row"><div><b>Marketplace catalog</b><small>Catalog release 3.0 · 9 listed integrations</small></div><span className="status-pill">Current</span></div><p className="tiny muted">This checks the catalog version shipped with this app. Provider binaries are not auto-downloaded or executed.</p><button className="secondary small" onClick={() => setNotice('Marketplace catalog is current: release 3.0.')}>Check catalog version</button></div>}
                {pluginManagerTab === 'intelligence' && <div className="plugin-manager-panel plugin-intelligence">
                  <div className="plugin-intel-grid">
                    <section className="plugin-intel-card"><b>1. AI Plugin Recommendations</b><p>Based on the current video workflow, suggested integrations:</p><span>ElevenLabs · voice · Runway · video · Canva · thumbnails</span><small>Recommendations are rule-based until an AI recommendation provider is connected.</small></section>
                    <section className="plugin-intel-card"><b>2. Visual Workflow Builder</b><p>Build a reusable sequence by selecting steps.</p><div className="workflow-picks">{['Script Writer','Scene Generator','Voice Studio','Subtitle Maker','Thumbnail Designer','SEO Assistant'].map(step => <button key={step} className={workflowSteps.includes(step) ? 'active' : ''} onClick={() => setWorkflowSteps(current => current.includes(step) ? current.filter(item => item !== step) : [...current,step])}>{workflowSteps.includes(step) ? '✓ ' : '+ '}{step}</button>)}</div><small>Sequence: {workflowSteps.length ? workflowSteps.join(' → ') : 'No steps selected'}</small></section>
                    <section className="plugin-intel-card"><b>3. AI Plugin Chains</b><p>Preview the ordered hand-off between selected workflow tools.</p><div className="workflow-sequence">{workflowSteps.length ? workflowSteps.map((step,index) => <span key={step}>{index + 1}. {step}</span>) : <span>Add workflow steps above.</span>}</div><small>Preview only; provider calls are not executed automatically.</small></section>
                    <section className="plugin-intel-card"><b>4. API Usage Monitor</b><p>Live provider usage is not available yet.</p><strong>Not connected</strong><small>No API calls, quotas, billing totals or token counts are fabricated. Connect provider usage endpoints to enable live metrics.</small></section>
                    <section className="plugin-intel-card"><b>5. Smart Plugin Diagnostics</b><p>{plugins.length} workspace entries · {plugins.filter(item => item.settings?.allowed).length} permitted</p><span>{pluginCredentialStatus.length} credential names configured</span><small>Checks local configuration only, not provider reachability or API validity.</small><button className="secondary small" onClick={() => { setPluginActivity(items => ['Diagnostics checked local plugin configuration · ' + new Date().toLocaleString(), ...items].slice(0,30)); setNotice('Local diagnostics complete. Provider connectivity has not been tested.'); }}>Run local diagnostics</button></section>
                    <section className="plugin-intel-card"><b>6. Plugin Ratings & Reviews</b><p>Private workspace feedback (stored in this browser session).</p><label>Rating: {pluginRating}/5</label><input type="range" min="1" max="5" value={pluginRating} onChange={event => setPluginRating(Number(event.target.value))}/><textarea value={pluginReview} onChange={event => setPluginReview(event.target.value)} placeholder="Write private feedback…"/><button className="secondary small" disabled={!pluginReview.trim()} onClick={() => { setPluginActivity(items => ['Private plugin feedback saved · ' + pluginRating + '/5 · ' + pluginReview.trim(), ...items].slice(0,30)); setPluginReview(''); setNotice('Feedback saved in this browser session only.'); }}>Save private feedback</button></section>
                    <section className="plugin-intel-card"><b>7. Multi-Plugin AI Agent</b><p>Plan a multi-tool video task from your selected steps.</p><button className="primary small" disabled={!topic.trim() || agentBusy || !workflowSteps.length} onClick={runMultiAgentWorkflow}>{agentBusy ? 'Running workflow…' : 'Run core AI workflow'}</button><small>Runs the built-in script, scene-image and 7-day content-plan stages. Your selected sequence remains a reusable workflow preview; external ChatGPT apps still need their own API/OAuth integration to run inside this website.</small></section>
                  </div>
                </div>}
              </div>
              <div className="plugin-tabs">
                <button className={pluginView === 'discover' ? 'plugin-tab active' : 'plugin-tab'} onClick={() => setPluginView('discover')}>Discover integrations</button>
                <button className={pluginView === 'installed' ? 'plugin-tab active' : 'plugin-tab'} onClick={() => setPluginView('installed')}>My workspace ({plugins.length})</button>
              </div>
              {pluginView === 'discover' && <>
              <div className="catalog-toolbar">
                <input aria-label="Search integrations" value={pluginSearch} onChange={e => setPluginSearch(e.target.value)} placeholder="Search Canva, Runway, YouTube…" />
                <select aria-label="Filter integration category" value={pluginCategory} onChange={e => setPluginCategory(e.target.value)}>
                  <option>All</option><option>Video</option><option>Design</option><option>Social</option><option>Audio</option><option>Storage</option>
                </select>
              </div>
              <div className="catalog-grid">
                {[
                  { name: 'Canva', description: 'Design thumbnails, posters and social creatives.', category: 'Design', url: 'https://www.canva.com/', mark: 'C' },
                  { name: 'Runway', description: 'AI video and creative production tools.', category: 'Video', url: 'https://runwayml.com/', mark: 'R' },
                  { name: 'Higgsfield', description: 'AI image and video generation workflows.', category: 'Video', url: 'https://higgsfield.ai/', mark: 'H' },
                  { name: 'YouTube', description: 'Upload videos and review channel performance.', category: 'Social', url: 'https://developers.google.com/youtube/v3', mark: 'YT' },
                  { name: 'Instagram', description: 'Professional account publishing APIs.', category: 'Social', url: 'https://developers.facebook.com/docs/instagram-platform/', mark: 'IG' },
                  { name: 'Facebook Pages', description: 'Manage Page content and publishing APIs.', category: 'Social', url: 'https://developers.facebook.com/docs/pages-api/', mark: 'f' },
                  { name: 'Figma', description: 'Design handoff and collaborative interface files.', category: 'Design', url: 'https://www.figma.com/developers/api', mark: 'F' },
                  { name: 'ElevenLabs', description: 'AI voice and speech generation services.', category: 'Audio', url: 'https://elevenlabs.io/docs', mark: '11' },
                  { name: 'Google Drive', description: 'Cloud file access and media organization.', category: 'Storage', url: 'https://developers.google.com/drive/api', mark: 'G' },
                ].filter(plugin => (pluginCategory === 'All' || plugin.category === pluginCategory) && (plugin.name + ' ' + plugin.description).toLowerCase().includes(pluginSearch.toLowerCase())).map(plugin => (
                  <article className="catalog-card" key={plugin.name}>
                    <div className="catalog-card-top">
                      <span className="catalog-mark">{plugin.mark}</span>
                      <span className="status-pill muted-pill">{plugin.category}</span>
                    </div>
                    <h3>{plugin.name}</h3>
                    <p>{plugin.description}</p>
                    <div className="catalog-actions">
                      <a className="secondary small" href={plugin.url} target="_blank" rel="noreferrer">Official setup</a>
                      <button className="primary small" disabled={busy || plugins.some(item => item.name.toLowerCase() === plugin.name.toLowerCase())} onClick={() => addCatalogPlugin(plugin)}>
                        {plugins.some(item => item.name.toLowerCase() === plugin.name.toLowerCase()) ? 'Added' : 'Add to workspace'}
                      </button>
                    </div>
                  </article>
                ))}
                {![
                  'Canva', 'Runway', 'Higgsfield', 'YouTube', 'Instagram', 'Facebook Pages', 'Figma', 'ElevenLabs', 'Google Drive'
                ].some(name => name.toLowerCase().includes(pluginSearch.toLowerCase())) && pluginSearch.trim() && <Empty title="No integrations found" text="Try another search term or category." />}
              </div>
              <div className="plugin-note">
                <ShieldCheck size={18} />
                <div><b>Secure connection setup</b><span>Adding an integration only saves it to this workspace. Use each provider's official setup page to configure OAuth or API access. Never paste private API secrets into plugin descriptions or chat.</span></div>
              </div>
              </>}
              <div className="upload-strip" style={{ display: pluginView === 'installed' ? 'none' : undefined }}>
                <div className="upload-symbol">
                  <Upload />
                </div>
                <div className="grow">
                  <b>Upload plugin package (.zip)</b>
                  <small>
                    Max 3.8 MiB · ZIP is stored for review, not executed.
                  </small>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".zip,application/zip"
                  onChange={e => setFile(e.target.files?.[0] || null)}
                />
                <button
                  className="secondary"
                  disabled={!file || busy}
                  onClick={uploadPackage}
                >
                  Upload ZIP
                </button>
              </div>
              <div className="list-panel" style={{ display: pluginView === 'installed' ? undefined : 'none' }}>
                {plugins.length ? (
                  plugins.map(p => (
                    <div className="list-row" key={p.id}>
                      <div className="list-icon">
                        <Puzzle />
                      </div>
                      <div className="grow">
                        <b>{p.name}</b>
                        <small>
                          {p.description || 'Custom plugin'} ·{' '}
                          {p.kind || 'plugin'}
                        </small>
                      </div>
                      <button
                        className={
                          'toggle ' + (p.status === 'Enabled' ? 'on' : '')
                        }
                        onClick={() => toggleItem('plugins', p)}
                      >
                        {p.status || 'Disabled'}
                      </button>
                      <button
                        className="icon-btn danger"
                        onClick={() => removeItem('plugins', p)}
                      >
                        <X size={17} />
                      </button>
                    </div>
                  ))
                ) : (
                  <Empty
                    title="Your marketplace is ready"
                    text="Add a plugin entry or upload a ZIP package to begin."
                  />
                )}
              </div>
            </>
          )}
          {section === 'skills' && (
            <>
              <div className="page-heading row-heading">
                <div>
                  <p className="eyebrow">TEACH YOUR AGENT</p>
                  <h1>Skills Manager</h1>
                  <p>Reusable instructions for your video workflow.</p>
                </div>
                <button
                  className="primary"
                  onClick={() => {
                    setShowAdd('skill');
                    setItemName('');
                    setItemDescription('');
                  }}
                >
                  <Plus size={17} /> Create skill
                </button>
              </div>
              <div className="skill-grid">
                {[
                  ...starterSkills.map(s => ({
                    ...s,
                    id: s.name,
                    status: 'Built-in',
                  })),
                  ...skills,
                ].map(s => (
                  <div className="skill-card" key={s.id}>
                    <div className="skill-top">
                      <div className="list-icon">
                        <Sparkles />
                      </div>
                      <span className="status-pill">
                        {s.status || 'Custom'}
                      </span>
                    </div>
                    <h3>{s.name}</h3>
                    <p>{s.description}</p>
                    {s.status !== 'Built-in' && (
                      <div className="skill-actions">
                        <button
                          className="secondary small"
                          onClick={() => toggleItem('skills', s)}
                        >
                          {' '}
                          {s.status === 'Enabled' ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          className="icon-btn danger"
                          onClick={() => removeItem('skills', s)}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
          {section === 'library' && (
            <>
              <div className="page-heading">
                <p className="eyebrow">YOUR MEDIA</p>
                <h1>Video Library</h1>
                <p>
                  Keep files on your phone and save smaller files to cloud
                  storage.
                </p>
              </div>
              <div className="upload-strip">
                <div className="upload-symbol">
                  <HardDrive />
                </div>
                <div className="grow">
                  <b>Choose a video or media file</b>
                  <small>
                    Phone copy stays local. Cloud upload limit: about 3.8 MiB per file
                    in this version.
                  </small>
                </div>
                <input
                  ref={videoRef}
                  type="file"
                  accept="video/*,image/*,audio/*"
                  onChange={e =>
                    setLocalFiles(
                      e.target.files ? Array.from(e.target.files) : []
                    )
                  }
                />
                <button
                  className="secondary"
                  disabled={!localFiles.length || busy}
                  onClick={uploadVideo}
                >
                  Save to cloud
                </button>
              </div>
              <div className="library-toolbar">
                <div className="searchbox">
                  <Search size={17} />
                  <input
                    placeholder="Search cloud files…"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>
                <span>{filteredAssets.length} files</span>
              </div>
              <div className="list-panel">
                {filteredAssets.length ? (
                  filteredAssets.map(a => (
                    <div className="list-row" key={a.id}>
                      <div className="list-icon">
                        <Archive />
                      </div>
                      <div className="grow">
                        <b>{a.filename || a.name}</b>
                        <small>
                          {a.size
                            ? (a.size / 1024 / 1024).toFixed(1) + ' MB'
                            : 'Cloud package'}{' '}
                          · Cloud storage
                        </small>
                      </div>
                      <span className="status-pill">Stored</span>
                    </div>
                  ))
                ) : (
                  <Empty
                    title="No cloud files yet"
                    text="Upload a ZIP package or a small media file. Your phone files are not deleted."
                  />
                )}
              </div>
            </>
          )}
          {section === 'publishing' && (
            <>
              <div className="page-heading">
                <p className="eyebrow">SHARE YOUR WORK</p>
                <h1>Social Publishing</h1>
                <p>
                  Connect official platform APIs before enabling uploads. Review
                  every video before publishing.
                </p>
              </div>
              <div className="platform-list">
                <div className="platform setup-platform">
                  <div className="platform-icon"><Youtube /></div>
                  <div className="grow">
                    <b>YouTube</b>
                    <small>{youtubeStatus.connected ? 'Google account authorization is active' : youtubeStatus.configured ? 'OAuth credentials configured' : 'OAuth credentials required'}</small>
                  </div>
                  <span className="status-pill">{youtubeStatus.connected ? 'Connected' : 'Not connected'}</span>
                  {youtubeStatus.connected
                    ? <button className="secondary small" onClick={refreshYouTubeStatus}>Refresh</button>
                    : <button className="primary small" disabled={!youtubeStatus.configured || youtubeBusy} onClick={connectYouTube}>{youtubeBusy ? 'Opening…' : 'Connect YouTube'}</button>}
                </div>
                <PlatformSetup
                  icon={<Instagram />}
                  name="Instagram"
                  detail="Professional account and Meta permissions required"
                />
                <PlatformSetup
                  icon={<Facebook />}
                  name="Facebook Pages"
                  detail="Page access token and publishing permissions required"
                />
              </div>
              <div className="panel theme-panel">
                <div className="section-head">
                  <div><p className="eyebrow">YOUTUBE AUTO PUBLISHER</p><h2>Upload a video</h2></div>
                  <span className="status-pill">{youtubeStatus.connected ? 'Account connected' : 'Connect account first'}</span>
                </div>
                <p className="muted">YouTube पर वीडियो सीधे अपलोड करें। बड़ी फ़ाइल आपके फोन से Google को भेजी जाती है; वह Bharat AI cloud storage में कॉपी नहीं होती।</p>
                <div className="form-grid">
                  <div><label>Video file</label><input ref={youtubeUploadRef} type="file" accept="video/*" disabled={!youtubeStatus.connected || youtubeUploadBusy} onChange={e => setYoutubeFile(e.target.files?.[0] || null)} /></div>
                  <div><label>Video title</label><input value={youtubeTitle} onChange={e => setYoutubeTitle(e.target.value)} maxLength={100} placeholder="वीडियो का टाइटल" /></div>
                  <div><label>Visibility</label><select value={youtubePrivacy} onChange={e => setYoutubePrivacy(e.target.value)}><option value="private">Private</option><option value="unlisted">Unlisted</option><option value="public">Public</option></select></div>
                </div>
                <label>Description</label>
                <textarea rows={3} value={youtubeDescription} onChange={e => setYoutubeDescription(e.target.value)} maxLength={5000} placeholder="वीडियो का description" />
                <label>Tags (comma separated)</label>
                <input value={youtubeTags} onChange={e => setYoutubeTags(e.target.value)} placeholder="Hindi, Shorts, Education" />
                <div className="studio-actions">
                  <button className="primary" disabled={!youtubeStatus.connected || !youtubeFile || !youtubeTitle.trim() || youtubeUploadBusy} onClick={uploadToYouTube}><Upload size={16} /> {youtubeUploadBusy ? 'Uploading…' : 'Upload to YouTube'}</button>
                  <button className="secondary" disabled={!youtubeStatus.connected || analyticsBusy} onClick={loadYouTubeAnalytics}>{analyticsBusy ? 'Loading…' : 'Load channel analytics'}</button>
                </div>
                {youtubeUploadBusy && <div className="progress-track"><div className="progress-fill" style={{ width: youtubeUploadProgress + '%' }} /></div>}
                {youtubeUploadBusy && <p className="tiny muted">Upload progress: {youtubeUploadProgress}%</p>}
                {youtubeAnalytics && <div className="stats-grid"><Stat icon={<Youtube />} label={youtubeAnalytics.channelTitle} value="Channel" /><Stat icon={<Activity />} label="Total views" value={Number(youtubeAnalytics.views).toLocaleString()} /><Stat icon={<Activity />} label="Subscribers" value={Number(youtubeAnalytics.subscribers).toLocaleString()} /><Stat icon={<Video />} label="Videos" value={Number(youtubeAnalytics.videos).toLocaleString()} /></div>}
                <p className="tiny muted">Public चुनने पर वीडियो सार्वजनिक हो सकता है। अपलोड से पहले title, description और visibility जाँचें। API quota और YouTube की processing लागू होगी।</p>
              </div>
                            <div className="panel theme-panel">
                <div className="section-head">
                  <div><p className="eyebrow">META SETUP</p>
                    <h2>Instagram + Facebook connection</h2>
                  </div>
                  <span className="status-pill muted-pill">Setup required</span>
                </div>
                <p className="muted">
                  Meta Developer App credentials are not configured yet. After the app owner completes Meta registration and creates the app, add the credentials securely before enabling account login or publishing.
                </p>
                <div className="studio-actions">
                  <a className="secondary" href="https://developers.facebook.com/apps/creation/" target="_blank" rel="noreferrer">Create Meta App</a>
                  <a className="secondary" href="https://developers.facebook.com/docs/instagram-platform/" target="_blank" rel="noreferrer">Instagram API Docs</a>
                  <a className="secondary" href="https://developers.facebook.com/docs/pages-api/" target="_blank" rel="noreferrer">Facebook Pages API</a>
                </div>
                <div className="settings-list">
                  <Setting icon={<ShieldCheck />} title="Account ownership" text="Use an account you own or have clear permission to manage." />
                  <Setting icon={<Instagram />} title="Instagram" text="A Professional account and approved publishing permissions are required." />
                  <Setting icon={<Facebook />} title="Facebook" text="A Facebook Page and the required Page permissions are required." />
                </div>
              </div>
              <div className="panel theme-panel">
                <div className="section-head">
                  <div><p className="eyebrow">PUBLISHING CALENDAR</p><h2>Schedule a post</h2></div>
                  <span className="status-pill">Approval required</span>
                </div>
                <p className="muted">एक ही पोस्ट को कई नेटवर्क के लिए एक साथ schedule करें। हर चुने हुए नेटवर्क की अलग approval entry बनेगी। यह planner और approval queue है; external publishing केवल configured platform integrations पर ही उपलब्ध होगा।</p>
                <div className="form-grid">
                  <div>
                    <label>Post / video title</label>
                    <input value={publishTitle} onChange={e => setPublishTitle(e.target.value)} maxLength={120} placeholder="वीडियो का नाम" />
                  </div>
                  <div className="post2all-platform-picker">
                    <div className="post2all-picker-heading"><label>Choose networks ({publishPlatforms.length}/15)</label><button type="button" className="text-action" onClick={() => setPublishPlatforms(publishPlatforms.length === SOCIAL_PLATFORMS.length ? [] : [...SOCIAL_PLATFORMS])}>{publishPlatforms.length === SOCIAL_PLATFORMS.length ? 'Clear all' : 'Select all'}</button></div>
                    <div className="post2all-platform-grid">
                      {SOCIAL_PLATFORMS.map(platform => (
                        <label className={'post2all-platform-option ' + (publishPlatforms.includes(platform) ? 'selected' : '')} key={platform}>
                          <input type="checkbox" checked={publishPlatforms.includes(platform)} onChange={() => togglePublishPlatform(platform)} />
                          <span>{platform}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label>Schedule date & time</label>
                    <input type="datetime-local" value={publishDate} onChange={e => setPublishDate(e.target.value)} />
                  </div>
                </div>
                <label>Notes (optional)</label>
                <textarea rows={2} value={publishNotes} onChange={e => setPublishNotes(e.target.value)} maxLength={1000} placeholder="Caption, hashtags या review notes" />
                <div className="studio-actions">
                  <button className="primary" disabled={publishBusy || !publishTitle.trim() || !publishDate || publishPlatforms.length === 0} onClick={addPublishItem}><Plus size={16} /> {publishBusy ? 'Saving…' : 'Schedule to ' + publishPlatforms.length + ' networks'}</button>
                  <button className="secondary" disabled={publishBusy} onClick={loadPublishItems}>Refresh calendar</button>
                </div>
              </div>
              <div className="panel theme-panel">
                <div className="section-head"><div><p className="eyebrow">APPROVAL QUEUE</p><h2>Scheduled posts ({publishItems.length})</h2></div></div>
                {publishItems.length ? (
                  <div className="list-panel">
                    {publishItems.slice().sort((a, b) => (a.scheduledAt || '').localeCompare(b.scheduledAt || '')).map(item => (
                      <div className="list-row" key={item.id}>
                        <div className="list-icon">{item.platform === 'YouTube' ? <Youtube /> : item.platform === 'Instagram' ? <Instagram /> : <Facebook />}</div>
                        <div className="grow">
                          <b>{item.name}</b>
                          <small>{item.platform} · {item.scheduledAt ? new Date(item.scheduledAt).toLocaleString() : 'No date'}{item.notes ? ' · ' + item.notes : ''}</small>
                        </div>
                        <span className="status-pill">{item.approvalStatus || 'Pending approval'}</span>
                        {item.approvalStatus !== 'Approved' && <button className="secondary small" disabled={publishBusy} onClick={() => updatePublishStatus(item, 'Approved')}>Approve</button>}
                        {item.approvalStatus !== 'Rejected' && <button className="secondary small" disabled={publishBusy} onClick={() => updatePublishStatus(item, 'Rejected')}>Reject</button>}
                        <button className="icon-btn danger" disabled={publishBusy} onClick={() => deletePublishItem(item)} aria-label="Delete scheduled post"><X size={16} /></button>
                      </div>
                    ))}
                  </div>
                ) : <Empty title="No scheduled posts" text="पहली पोस्ट जोड़ें; वह यहाँ approval queue में दिखाई देगी।" />}
              </div>
              <div className="notice warning">
                <ShieldCheck size={18} /> यह सुविधा एक पोस्ट को 15 नेटवर्क के लिए अलग-अलग schedule और approve करती है। Calendar में save होना वास्तविक publishing नहीं है। YouTube का direct upload अलग uploader से चलता है; Instagram/Facebook के Meta credentials और बाकी networks के official API/OAuth integrations अभी configure और test होने बाकी हैं।
              </div>
            </>
          )}
          {section === 'plans' && (
            <>
              <div className="page-heading"><p className="eyebrow">BHARAT AI MEMBERSHIP</p><h1>Choose your plan</h1><p>Free से Power+ तक अपनी creator जरूरत के अनुसार plan चुनें। सभी कीमतें USD में दिखाई गई हैं।</p></div>
              <div className="plan-status-strip"><div><small>Current active plan</small><b>{activePlan}</b></div><div><small>Saved preference</small><b>{preferredPlan}</b></div><span className="status-pill">No payment connected</span></div>
              <div className="plans-grid">
                {[
                  {name:'Free',tag:'शुरुआत करने के लिए',price:'$0',desc:'Basic AI creator tools और project planning.',features:['AI script generation — basic access','Limited scene image generation','Basic subtitle drafts','Local video preview','Community-level support'],limit:'Basic usage limits',action:'Current free plan'},
                  {name:'Low',tag:'Light creator use',price:'$5',desc:'कम मात्रा में नियमित content बनाने वालों के लिए.',features:['Free के सभी features','Higher AI script allowance','More scene image generations','AI translation access','Standard project workspace'],limit:'Low usage limits',action:'Choose Low'},
                  {name:'Medium',tag:'Growing creators',price:'$10',desc:'हर सप्ताह कई Shorts और Reels बनाने के लिए.',features:['Low के सभी features','Higher script और image allowance','7-day AI content planner','Multi-agent workflow access','Expanded cloud library allowance'],limit:'Medium usage limits',action:'Choose Medium'},
                  {name:'High',tag:'Active creators',price:'$15',desc:'बड़े content schedules और workflows के लिए.',features:['Medium के सभी features','High AI generation allowance','Advanced creator workflow access','Priority queue — provider support required','Expanded storage allowance'],limit:'High usage limits',action:'Choose High'},
                  {name:'Power+',tag:'Maximum creator tier',price:'$29',desc:'सबसे अधिक usage की जरूरत वाले creators के लिए.',features:['High के सभी features','Highest planned AI usage allowance','Full creator tools bundle','Largest planned storage allowance','Priority support — setup required'],limit:'Power+ usage limits',action:'Choose Power+'}
                ].map((plan,index) => (
                  <div className={'plan-card ' + (plan.name === activePlan ? 'plan-current' : '') + (plan.name === 'Power+' ? ' plan-premium' : '')} key={plan.name}>
                    <div className="plan-card-head"><div><span className="plan-index">PLAN 0{index+1}</span><h2>{plan.name}</h2></div>{plan.name === activePlan ? <span className="status-pill">Active</span> : plan.name === 'Power+' ? <span className="status-pill">Top tier</span> : null}</div>
                    <p className="plan-tag">{plan.tag}</p><div className="plan-price">{plan.price}</div><p className="plan-description">{plan.desc}</p><div className="plan-limit">{plan.limit}</div>
                    <ul>{plan.features.map(feature => <li key={feature}><Check size={15}/><span>{feature}</span></li>)}</ul>
                    <button className={plan.name === activePlan ? 'secondary full' : 'primary full'} disabled={plan.name === activePlan} onClick={() => { setPreferredPlan(plan.name); try { localStorage.setItem('bharat-ai-preferred-plan',plan.name); } catch {} setNotice(plan.name === 'Free' ? 'Free plan selected.' : plan.name + ' preference saved. Payment setup is not connected, so your active plan remains Free.'); }}>{plan.name === activePlan ? 'Current plan' : plan.action}</button>
                  </div>
                ))}
              </div>
              <div className="notice warning"><ShieldCheck size={17}/> दिखाई गई कीमतें USD में हैं। अभी plan चुनने से केवल आपकी पसंद इस device पर save होती है। Payment gateway, subscription billing, server-side usage quotas और automatic plan activation अभी connected नहीं हैं; कोई payment नहीं लिया जाएगा और paid plan active नहीं होगा। Billing period और taxes भी अभी तय नहीं हैं।</div>
            </>
          )}

          {section === 'settings' && (
            <>
              <div className="page-heading">
                <p className="eyebrow">WORKSPACE CONTROL CENTER</p>
                <h1>Settings Center</h1>
                <p>16 organized settings areas · Professional layout · Cloud sync</p>
              </div>
              <div className="settings-statusbar">
                <span className="status-pill"><Cloud size={13}/> Cloud storage</span>
                <span className="status-pill">Role: {settingsRole === 'admin' ? 'Admin' : 'User'}</span>
                <span className="tiny muted">{settingsUpdatedAt ? 'Last saved: ' + new Date(settingsUpdatedAt).toLocaleString() : settingsLoaded ? 'Not saved yet' : 'Cloud settings not loaded'}</span>
                <button className="secondary small" onClick={loadSettings} disabled={settingsBusy}>Refresh cloud settings</button>
              </div>
              <div className="settings-layout">
                <nav className="settings-nav" aria-label="Settings categories">
                  {settingsGroups.map(group => {
                    const Icon = group.icon;
                    return <button key={group.id} className={'settings-nav-item ' + (settingsTab === group.id ? 'active' : '')} onClick={() => setSettingsTab(group.id)}>
                      <Icon size={16}/><span>{group.title}</span><ChevronRight size={14}/>
                    </button>;
                  })}
                </nav>
                <div className="settings-content">
                  {settingsGroups.filter(group => group.id === settingsTab).map(group => (
                    <section className="settings-section-card" key={group.id}>
                      <div className="settings-section-heading">
                        <div><p className="eyebrow">SETTINGS / {group.title.toUpperCase()}</p><h2>{group.title}</h2><p>{group.description}</p></div>
                        <span className="status-pill">Cloud synced</span>
                      </div>
                      {group.id === 'account' && <div className="settings-account-summary">
                        <div><small>Signed-in account</small><b>{user.name || 'Bharat AI user'}</b><span>{user.email || 'Email scope not shared'}</span></div>
                        <div><small>Access role</small><b>{settingsRole === 'admin' ? 'Administrator' : 'Standard user'}</b><span>Role is verified by the backend.</span></div>
                      </div>}
                      <div className="settings-fields">
                        {group.fields.map(field => {
                          const value = field.adminOnly ? adminSettingsData[field.key] : settingsData[field.key];
                          const locked = Boolean(field.adminOnly && settingsRole !== 'admin');
                          return <div className="settings-field" key={field.key}>
                            <label htmlFor={'setting-' + field.key}>{field.label}</label>
                            {field.type === 'toggle' ? <button id={'setting-' + field.key} type="button" disabled={locked} aria-pressed={Boolean(value)} className={'settings-toggle ' + (value ? 'on' : '')} onClick={() => field.adminOnly ? setAdminSettingsData(current => ({ ...current, [field.key]: !current[field.key] })) : setSettingsData(current => ({ ...current, [field.key]: !current[field.key] }))}><span>{value ? 'On' : 'Off'}</span><i/></button>
                              : field.type === 'select' ? <select id={'setting-' + field.key} disabled={locked} value={String(value ?? '')} onChange={event => setSettingsData(current => ({ ...current, [field.key]: event.target.value }))}>{(field.options || []).map(option => <option key={option} value={option}>{option}</option>)}</select>
                              : <input id={'setting-' + field.key} disabled={locked} value={String(value ?? '')} maxLength={120} onChange={event => setSettingsData(current => ({ ...current, [field.key]: event.target.value }))}/>}
                            {locked && <small className="field-lock-note">Admin role required</small>}
                          </div>;
                        })}
                      </div>
                      {group.id === 'ai-provider' && <div className="panel provider-panel settings-extra-panel">
                        <p className="eyebrow">SECURE CREDENTIALS</p><h3>API configuration</h3>
                        <p className="muted">API credentials must be added in AppDeploy backend Secrets. They are never entered into this page or exposed to the browser.</p>
                        <button className="secondary small" disabled={pluginStatusBusy} onClick={refreshPluginConnections}>{pluginStatusBusy ? 'Checking…' : 'Check credentials'}</button>
                        <div className="credential-status-grid">{['CANVA_API_KEY','RUNWAY_API_KEY','HIGGSFIELD_API_KEY','YOUTUBE_CLIENT_ID','INSTAGRAM_ACCESS_TOKEN','FACEBOOK_PAGE_ACCESS_TOKEN','FIGMA_ACCESS_TOKEN','ELEVENLABS_API_KEY','GOOGLE_DRIVE_CLIENT_ID'].map(name => <div key={name}><span>{name.replaceAll('_', ' ')}</span><b className={pluginCredentialStatus.includes(name) ? 'connected' : ''}>{pluginCredentialStatus.includes(name) ? 'Configured' : 'Not checked / missing'}</b></div>)}</div>
                        <p className="tiny muted">Credential status only confirms secret names. It does not test provider connectivity or reveal values.</p>
                      </div>}
                      {group.id === 'storage' && <div className="settings-info-grid">
                        <div><Cloud size={18}/><b>{assets.length} cloud library items</b><small>Files uploaded through this dashboard.</small></div>
                        <div><HardDrive size={18}/><b>Device downloads</b><small>Files downloaded on Android remain on your phone.</small></div>
                      </div>}
                      {group.id === 'plans' && <div className="notice warning">Plan preference cloud में save होती है। Payment gateway, billing, server-side quotas और paid activation अभी connected नहीं हैं। कोई payment नहीं लिया जाएगा। <button className="secondary small" onClick={() => setSection('plans')}>View plan prices</button></div>}
                      {group.id === 'security' && <div className="panel theme-panel settings-extra-panel">
                        <div className="section-head"><div><p className="eyebrow">SECURITY CENTER</p><h3>Account protection</h3></div><span className="status-pill">Private</span></div>
                        <p className="muted">Review the protections enabled for your signed-in account.</p>
                        <button className="primary small" onClick={loadSecurityCenter} disabled={securityBusy}>{securityBusy ? 'Checking…' : 'Run security check'}</button>
                        {securityStatus && <div className="settings-list security-check-list">{['authenticationRequired','ownerScopedData','serverSideSecrets','perUserRateLimits','uploadTypeValidation','securityLogs'].map(key => <Setting key={key} icon={<ShieldCheck/>} title={key.replace(/([A-Z])/g,' $1')} text={securityStatus[key] ? 'Enabled' : 'Not confirmed'}/>)}<p className="tiny muted">Cloud upload limit: {securityStatus.uploadLimitMb} MB. Rate limits are best-effort per-user controls; they are not DDoS protection.</p></div>}
                        {securityLogs.length > 0 && <div className="security-log-list"><b>Recent security events</b>{securityLogs.map((entry:any) => <div className="plugin-log-row" key={entry.id}><Clock3 size={14}/><span>{entry.action} · {entry.detail} · {new Date(entry.createdAt).toLocaleString()}</span></div>)}</div>}
                        <div className="settings-legacy-info"><Setting icon={<LockKeyhole/>} title="Private workspace" text="Projects and uploaded records are scoped to your signed-in account."/><Setting icon={<ShieldCheck/>} title="Safe plugin policy" text="Uploaded ZIPs are stored only; review packages before installing or running code."/></div>
                      </div>}
                      {group.id === 'oracle' && <div className="panel provider-panel settings-extra-panel oracle-panel">
                        <p className="eyebrow">DATABASE INTEGRATION</p>
                        <h3>Oracle Database · ORDS</h3>
                        <p className="muted">Oracle को जोड़ने के लिए सुरक्षित Oracle REST Data Services (ORDS) endpoint चाहिए। Connection URL और token को केवल backend Secrets में रखें—इस Settings form, browser या chat में नहीं।</p>
                        <div className="oracle-status-row"><span className="status-pill">Setup required</span><span className="tiny muted">Live database connection अभी configured या verified नहीं है।</span></div>
                        <div className="oracle-steps"><div><b>1. Oracle service</b><small>Oracle Cloud Autonomous Database या Oracle Database के साथ ORDS enable करें।</small></div><div><b>2. Secure credentials</b><small>Backend Secrets में ORACLE_ORDS_BASE_URL और ORACLE_ORDS_TOKEN configure करें।</small></div><div><b>3. API mapping</b><small>Projects, workspace settings और asset metadata के लिए ORDS REST endpoints तय होने के बाद integration चालू होगा।</small></div></div>
                        <div className="notice warning"><ShieldCheck size={16}/> अभी ऐप का मौजूदा cloud storage/database चलता रहेगा। Oracle credentials और endpoint मिलने तथा connection test पास होने से पहले कोई data Oracle में migrate नहीं होगा।</div>
                      </div>}
                      {group.id === 'connected' && <div className="settings-info-grid">
                        <div><Youtube size={18}/><b>YouTube: {youtubeStatus.connected ? 'Connected' : 'Not connected'}</b><small>Open Social Publishing to connect or upload.</small><button className="secondary small" onClick={() => setSection('publishing')}>Open publishing</button></div>
                        <div><Puzzle size={18}/><b>Other integrations</b><small>Review Canva, Runway, Instagram, Facebook and Drive setup.</small><button className="secondary small" onClick={() => setSection('plugins')}>Open marketplace</button></div>
                      </div>}
                      {group.id === 'advanced' && <div className="admin-controls-panel">
                        {settingsRole === 'admin' ? <>
                          <p className="eyebrow">SERVER-VERIFIED ADMIN CONTROLS</p><h3>Workspace administration</h3>
                          <div className="settings-fields">
                            <div className="settings-field"><label>Maintenance mode</label><button type="button" className={'settings-toggle ' + (adminSettingsData.maintenanceMode ? 'on' : '')} aria-pressed={adminSettingsData.maintenanceMode} onClick={() => setAdminSettingsData(current => ({...current, maintenanceMode: !current.maintenanceMode}))}><span>{adminSettingsData.maintenanceMode ? 'On' : 'Off'}</span><i/></button></div>
                            <div className="settings-field"><label>Require plugin review before approval</label><button type="button" className={'settings-toggle ' + (adminSettingsData.requirePluginReview ? 'on' : '')} aria-pressed={adminSettingsData.requirePluginReview} onClick={() => setAdminSettingsData(current => ({...current, requirePluginReview: !current.requirePluginReview}))}><span>{adminSettingsData.requirePluginReview ? 'On' : 'Off'}</span><i/></button></div>
                          </div>
                          <button className="primary small" onClick={saveAdminSettings} disabled={adminSettingsBusy}>{adminSettingsBusy ? 'Saving…' : 'Save admin controls to cloud'}</button>
                        </> : <div className="notice warning"><ShieldCheck size={17}/> Admin controls are locked for this account. The backend grants Admin only when the authenticated AppDeploy token includes the admin scope. All other accounts remain User, and Admin-only API routes enforce that scope on the server.</div>}
                      </div>}
                      {group.id === 'voice' && <p className="tiny muted">Voice speed and language are saved as defaults. Browser voice preview is still device-based and does not create a downloadable audio file.</p>}
                      {group.id === 'templates' && <p className="tiny muted">These are saved default preferences. They do not overwrite existing project templates.</p>}
                      {group.id === 'support' && <div className="notice">For a bug report, include the screen name, steps to reproduce and the visible error. Do not include passwords or API keys.</div>}
                      {group.id === 'about' && <div className="settings-info-grid"><div><b>Bharat AI Video Agent</b><small>Creator workspace · Current deployed release</small></div><div><b>Privacy</b><small>Workspace records are scoped to the signed-in account. Review connected provider permissions separately.</small></div></div>}
                      <div className="settings-save-row">
                        <span className="tiny muted">{group.id === 'advanced' && settingsRole !== 'admin' ? 'Admin-only controls are locked.' : 'Your changes are saved only after you press Save.'}</span>
                        <button className="primary" onClick={saveSettings} disabled={settingsBusy || !settingsLoaded}>{settingsBusy ? 'Saving…' : 'Save to Cloud'}</button>
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            </>
          )}

        </div>
        <section className="social-follow" aria-label="Follow Futuretechhindi">
          <div className="social-follow-copy">
            <p className="eyebrow">STAY CONNECTED</p>
            <h2>Follow Futuretechhindi Official</h2>
            <p>AI, technology tips, creative videos aur naye updates ke liye hamare social platforms follow karein.</p>
          </div>
          <div className="social-follow-links">
            <a href="https://youtube.com/@futuretechhindi-official?si=E33fYFiOeUOPrjid" target="_blank" rel="noopener noreferrer" aria-label="Follow on YouTube">
              <span className="social-follow-icon"><Youtube size={19} /></span><span><b>YouTube</b><small>@futuretechhindi-official</small></span><ChevronRight size={17} />
            </a>
            <a href="https://www.facebook.com/share/1GecQq2UeG/" target="_blank" rel="noopener noreferrer" aria-label="Follow on Facebook">
              <span className="social-follow-icon"><Facebook size={19} /></span><span><b>Facebook</b><small>Futuretechhindi Official</small></span><ChevronRight size={17} />
            </a>
            <a href="https://www.instagram.com/futuretechhindi.official?hvrq=Ym02MDVxaTRvbXFh" target="_blank" rel="noopener noreferrer" aria-label="Follow on Instagram">
              <span className="social-follow-icon"><Instagram size={19} /></span><span><b>Instagram</b><small>@futuretechhindi.official</small></span><ChevronRight size={17} />
            </a>
            <a href="https://www.threads.com/@futuretechhindi.official" target="_blank" rel="noopener noreferrer" aria-label="Follow on Threads">
              <span className="social-follow-icon social-threads">@</span><span><b>Threads</b><small>@futuretechhindi.official</small></span><ChevronRight size={17} />
            </a>
            <a href="https://share.golivegram.com/profile/futuer_tech_hindi_official" target="_blank" rel="noopener noreferrer" aria-label="Follow on GoLivegram">
              <span className="social-follow-icon social-golive">▶</span><span><b>GoLivegram</b><small>futuer_tech_hindi_official</small></span><ChevronRight size={17} />
            </a>
          </div>
        </section>
        <footer>
          BHARAT AI VIDEO AGENT <span>·</span> Built for creators <span>·</span> Follow <a href="https://instagram.com/futuretechhindi.official" target="_blank" rel="noopener noreferrer">Futuretechhindi Official</a>
        </footer>
      </main>
      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h2>
                {showAdd === 'plugin' ? 'Add a plugin' : 'Create a skill'}
              </h2>
              <button className="icon-btn" onClick={() => setShowAdd(null)}>
                <X />
              </button>
            </div>
            <label>Name</label>
            <input
              value={itemName}
              onChange={e => setItemName(e.target.value)}
              placeholder={
                showAdd === 'plugin'
                  ? 'e.g. Voice Generator'
                  : 'e.g. Hindi Storytelling'
              }
            />
            <label>Description / instructions</label>
            <textarea
              rows={4}
              value={itemDescription}
              onChange={e => setItemDescription(e.target.value)}
              placeholder="What should this plugin or skill do?"
            />
            <button
              className="primary full"
              disabled={!itemName.trim() || busy}
              onClick={() => saveCustom(showAdd)}
            >
              Save {showAdd}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: any) {
  return (
    <div className="stat">
      <div className="stat-icon">{icon}</div>
      <div>
        <b>{value}</b>
        <small>{label}</small>
      </div>
    </div>
  );
}
function Quick({ icon, title, text, onClick }: any) {
  return (
    <button className="quick-card" onClick={onClick}>
      <div className="quick-icon">{icon}</div>
      <b>{title}</b>
      <p>{text}</p>
      <ChevronRight className="quick-arrow" size={17} />
    </button>
  );
}
function Platform({ icon, name, detail }: any) {
  return (
    <div className="platform">
      <div className="platform-icon">{icon}</div>
      <div>
        <b>{name}</b>
        <small>{detail}</small>
      </div>
      <span className="status-pill">Ready to connect</span>
    </div>
  );
}
function PlatformSetup({ icon, name, detail }: any) {
  return (
    <div className="platform setup-platform">
      <div className="platform-icon">{icon}</div>
      <div className="grow">
        <b>{name}</b>
        <small>{detail}</small>
      </div>
      <span className="status-pill muted-pill">Not connected</span>
    </div>
  );
}
function Info({ icon, title, text }: any) {
  return (
    <div className="info-card">
      <div className="quick-icon">{icon}</div>
      <b>{title}</b>
      <p>{text}</p>
    </div>
  );
}
function Empty({ title, text }: any) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <FolderOpen />
      </div>
      <b>{title}</b>
      <p>{text}</p>
    </div>
  );
}
function Setting({ icon, title, text }: any) {
  return (
    <div className="setting-row">
      <div className="list-icon">{icon}</div>
      <div>
        <b>{title}</b>
        <small>{text}</small>
      </div>
      <Check className="check-icon" />
    </div>
  );
}

export default App;
