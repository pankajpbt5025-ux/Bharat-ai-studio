import { router, json, error, requireAuth, withScopes, auth, db, storage, ai, secrets } from '@appdeploy/sdk';

type WorkspaceItem = {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  status?: string;
  kind?: string;
  format?: string;
  language?: string;
  duration?: string;
  filename?: string;
  size?: number;
  path?: string;
  createdAt: string;
};

function makeId() {
  return crypto.randomUUID();
}

function safeName(value: unknown) {
  return typeof value === 'string' ? value.trim().slice(0, 120) : '';
}

function aiServiceError(err: unknown, fallback: string) {
  const detail = err instanceof Error ? err.message : String(err || fallback);
  if (/ai_usage_limit_exceeded|AI usage limit exceeded/i.test(detail)) {
    const resetMatch = detail.match(/"daily"\s*:\s*"([^"]+)"/);
    let resetText = '';
    if (resetMatch?.[1]) {
      const resetDate = new Date(resetMatch[1]);
      if (!Number.isNaN(resetDate.getTime())) {
        resetText = ' It should reset around ' + resetDate.toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          dateStyle: 'medium',
          timeStyle: 'short',
        }) + ' IST.';
      }
    }
    return error('Bharat AI daily generation limit has been reached. Please try again after the limit resets.' + resetText, 429);
  }
  if (/\b429\b|rate.?limit|too many requests/i.test(detail)) {
    return error('The AI service is temporarily busy. Please wait a little and try again.', 429);
  }
  return error(detail.slice(0, 300) || fallback, 502);
}



const userSettingKeys = new Set([
  'workspaceName', 'profileVisibility', 'appLanguage', 'theme', 'fontSize', 'layoutDensity',
  'defaultProvider', 'defaultModel', 'fallbackProvider', 'resolution', 'aspectRatio', 'frameRate',
  'videoFormat', 'autoCaptions', 'storageMode', 'autoSave', 'backupFrequency', 'generationComplete',
  'generationFailed', 'securityAlerts', 'weeklyDigest', 'preferredPlan', 'billingNotice', 'loginAlerts',
  'rememberSession', 'privateAnalytics', 'publishApproval', 'defaultPublishTarget', 'developerMode',
  'diagnostics', 'voiceLanguage', 'voiceAccent', 'voiceRate', 'shortsTemplate', 'longTemplate',
  'squareTemplate', 'contentLanguage', 'contentCategory', 'contentStyle', 'helpPreference', 'releaseNotes',
]);

async function listOwned(table: string, ownerId: string) {
  const result = await db.list<WorkspaceItem>(table, {
    limit: 100,
    filter: { ownerId },
  });
  return result.items;
}

async function recordSecurityEvent(ownerId: string, action: string, detail: string) {
  await db.add('bharat_security_events', [{
    id: makeId(), ownerId, action, detail: detail.slice(0, 180),
    createdAt: new Date().toISOString(),
  }]);
}

function rateLimit(bucket: string, maximum: number, windowMs: number) {
  return async (ctx: any) => {
    const ownerId = ctx.user!.userId;
    const safeOwner = ownerId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 90);
    const id = safeOwner + '_' + bucket;
    const now = Date.now();
    const [current] = await db.get<{ windowStart: number; count: number }>('bharat_security_limits', [id], { consistent: true });
    if (!current) {
      await db.tx.add('bharat_security_limits', [{ id, windowStart: now, count: 1 }]);
      return;
    }
    if (now - current.windowStart >= windowMs) {
      await db.update('bharat_security_limits', [{ id, record: { windowStart: now, count: 1 } }]);
      return;
    }
    if (current.count >= maximum) {
      await recordSecurityEvent(ownerId, 'Rate limit blocked', bucket);
      return error('Too many requests. Please wait and try again.', 429);
    }
    await db.update('bharat_security_limits', [{ id, record: { windowStart: current.windowStart, count: current.count + 1 } }]);
  };
}

export const handler = router({
  'POST /api/ai/scene-image': [
    requireAuth(),
    rateLimit('scene_image', 6, 60_000),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 1800) : '';
      const format = safeName(body.format) || 'Shorts / Reels';
      const language = safeName(body.language) || 'Hindi + English';
      if (!topic) return error('Video topic is required.', 400);
      try {
        const generated = await ai.imageGen({
          prompt: 'Create one polished cinematic storyboard still for a video about: ' + topic + '. Intended format: ' + format + '. Language/context: ' + language + '. No captions, no watermark, no logos, no UI. Compose a clear visual suitable as a video scene; use a vertical 9:16 composition for Shorts/Reels and a widescreen 16:9 composition for long videos.',
          maxOutputBytes: 1000000,
        });
        const id = makeId();
        const path = 'users/' + ctx.user!.userId + '/ai-scenes/' + id;
        const [stored] = await storage.write([
          { path, content: generated.image.data, contentType: generated.image.mimeType },
        ]);
        if (!stored) return error('Generated image could not be saved to cloud storage.', 500);
        const item: WorkspaceItem = {
          id,
          ownerId: ctx.user!.userId,
          name: topic.slice(0, 120) + ' — AI scene',
          filename: 'bharat-ai-scene-' + id + '.png',
          size: generated.image.bytes,
          path,
          status: 'Generated',
          kind: 'ai-scene',
          createdAt: new Date().toISOString(),
        };
        const [saved] = await db.add('bharat_assets', [item]);
        if (!saved) return error('Scene image was created but its library record could not be saved.', 500);
        return json({ item, imageData: generated.image.data, mimeType: generated.image.mimeType });
      } catch (err) {
        return aiServiceError(err, 'Image generation is temporarily unavailable.');
      }
    }
  ],
  'POST /api/ai/script': [
    requireAuth(),
    rateLimit('ai_script', 8, 60_000),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 3000) : '';
      const language = safeName(body.language) || 'Hindi + English';
      const format = safeName(body.format) || 'Shorts / Reels';
      const duration = safeName(body.duration) || '45 seconds';
      if (!topic) return error('Video topic is required.', 400);
      try {
        const result = await ai.generate({
          system: 'You are Bharat AI Video Agent, an expert bilingual video scriptwriter and production planner. Write original, accurate, engaging content. If facts are uncertain, clearly flag them for verification. Do not claim to render or export a video.',
          prompt: 'Create a complete video production draft. Topic: ' + topic + '. Language: ' + language + '. Format: ' + format + '. Duration: ' + duration + '. Return: 1) three title options, 2) a strong opening hook, 3) scene-by-scene script with approximate timestamps and visual directions, 4) voiceover narration, 5) on-screen captions, 6) thumbnail concept, 7) description and hashtags. Keep the requested language. For Hindi + English, use natural Hindi in Devanagari with useful English terms. Clearly separate sections.',
          maxTokens: 5000,
          thinkingMode: 'FAST'
        });
        return json({ draft: result.text });
      } catch (err) {
        return aiServiceError(err, 'AI generation service is temporarily unavailable.');
      }
    }
  ],
  'POST /api/ai/translate': [
    requireAuth(),
    rateLimit('ai_translate', 8, 60_000),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const sourceText = typeof body.text === 'string' ? body.text.trim().slice(0, 8000) : '';
      const allowedTargets = ['Hindi', 'English', 'Hinglish', 'Spanish', 'French', 'Arabic'];
      const targetLanguage = safeName(body.targetLanguage);
      if (!sourceText) return error('Text to translate is required.', 400);
      if (!allowedTargets.includes(targetLanguage)) return error('Choose a supported target language.', 400);
      try {
        const result = await ai.generate({
          system: 'You are a careful professional translator. Preserve meaning, names, numbers, tone and paragraph structure. Do not add facts or explanations. Return only the translated text.',
          prompt: 'Translate the following content into ' + targetLanguage + '. Preserve formatting and do not summarize:\n\n' + sourceText,
          maxTokens: 3500,
          thinkingMode: 'FAST'
        });
        return json({ translation: result.text });
      } catch (err) {
        return aiServiceError(err, 'Translation is temporarily unavailable.');
      }
    }
  ],
  'POST /api/ai/content-plan': [
    requireAuth(),
    rateLimit('ai_content_plan', 6, 60_000),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 1500) : '';
      const language = safeName(body.language) || 'Hindi';
      const format = safeName(body.format) || 'Shorts / Reels';
      if (!topic) return error('A content topic is required.', 400);
      try {
        const result = await ai.generate({
          system: 'You are a practical creator content strategist. Make a realistic, original seven-day content plan. Avoid unsupported factual claims and include a verification reminder for factual topics.',
          prompt: 'Create a seven-day content calendar for this topic: ' + topic + '. Language: ' + language + '. Preferred format: ' + format + '. For each day include: content angle, hook, suggested format, short CTA, and a draft title. Keep the plan concise and distinct across all seven days. Return plain text with clear day headings.',
          maxTokens: 3000,
          thinkingMode: 'FAST'
        });
        return json({ plan: result.text });
      } catch (err) {
        return aiServiceError(err, 'Content planning is temporarily unavailable.');
      }
    }
  ],
  'POST /api/ai/content-plan-30': [
    requireAuth(),
    rateLimit('ai_content_plan_30', 3, 60_000),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 1500) : '';
      const language = safeName(body.language) || 'Hindi';
      const format = safeName(body.format) || 'Shorts / Reels';
      if (!topic) return error('A content topic is required.', 400);
      try {
        const result = await ai.generate({
          system: 'You are a practical creator content strategist. Build a realistic 30-day calendar with varied, non-repetitive ideas. Avoid unsupported factual claims and include verification reminders for factual topics.',
          prompt: 'Create a 30-day daily content calendar for this topic: ' + topic + '. Language: ' + language + '. Preferred format: ' + format + '. For every day include a concise angle, opening hook, suggested format, working title and short CTA. Vary formats and angles; do not repeat ideas. Return clear Day 1 through Day 30 headings. End with a reminder to verify facts and schedule posts manually.',
          maxTokens: 5000,
          thinkingMode: 'FAST'
        });
        return json({ plan: result.text });
      } catch (err) {
        return aiServiceError(err, '30-day content planning is temporarily unavailable.');
      }
    }
  ],
  'POST /api/ai/seo-pack': [
    requireAuth(),
    rateLimit('ai_seo_pack', 6, 60_000),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 1500) : '';
      const script = typeof body.script === 'string' ? body.script.trim().slice(0, 7000) : '';
      const language = safeName(body.language) || 'Hindi + English';
      const format = safeName(body.format) || 'Shorts / Reels';
      if (!topic && !script) return error('A topic or script is required.', 400);
      try {
        const result = await ai.generate({
          system: 'You are a careful video SEO editor. Create honest metadata that accurately describes the supplied content. Never promise virality, invent facts, or use misleading clickbait.',
          prompt: 'Create a platform-ready SEO pack for this video. Topic: ' + topic + '. Format: ' + format + '. Language: ' + language + '. Script/context:\\n' + script + '\\nReturn: 5 concise title options, one accurate description, 10-15 relevant keywords, 5-8 hashtags, and a short thumbnail text suggestion. Keep Hindi in Devanagari when Hindi is requested. Avoid unsupported claims.',
          maxTokens: 2200,
          thinkingMode: 'FAST'
        });
        return json({ pack: result.text });
      } catch (err) {
        return aiServiceError(err, 'SEO metadata generation is temporarily unavailable.');
      }
    }
  ],
  'GET /api/youtube/status': [
    requireAuth(),
    async ctx => {
      const names = await secrets.listSecretNames();
      const configured = names.includes('YOUTUBE_CLIENT_ID') && names.includes('YOUTUBE_CLIENT_SECRET');
      const tokenId = 'yt_' + ctx.user!.userId.replace(/[^a-zA-Z0-9_-]/g, '_');
      const [connection] = await db.get<{ userId: string; refreshToken?: string; connectedAt?: string }>(
        'bharat_youtube_connections',
        [tokenId],
        { consistent: true }
      );
      return json({
        configured,
        connected: Boolean(connection?.refreshToken && connection.userId === ctx.user!.userId),
        connectedAt: connection?.connectedAt || null,
      });
    },
  ],
  'GET /api/youtube/connect': [
    requireAuth(),
    async ctx => {
      const names = await secrets.listSecretNames();
      if (!names.includes('YOUTUBE_CLIENT_ID') || !names.includes('YOUTUBE_CLIENT_SECRET')) {
        return error('YouTube OAuth credentials are not configured in the app backend.', 409);
      }
      const clientId = await secrets.readSecret('YOUTUBE_CLIENT_ID');
      const state = crypto.randomUUID();
      const expiresAt = Date.now() + 10 * 60 * 1000;
      const [saved] = await db.tx.add('bharat_youtube_oauth_states', [{
        id: state,
        userId: ctx.user!.userId,
        expiresAt,
      }]);
      if (!saved) return error('Could not start secure YouTube sign-in. Please retry.', 500);
      const redirectUri = 'https://bharat-ai-video-agent-dsqvsv.v2.appdeploy.ai/api/youtube/oauth/callback';
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
        access_type: 'offline',
        prompt: 'consent',
        state,
      });
      return json({ authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth?' + params.toString() });
    },
  ],
  'GET /api/youtube/oauth/callback': [
    async ctx => {
      const code = ctx.query.code;
      const state = ctx.query.state;
      const oauthError = ctx.query.error;
      const redirectToApp = (result: 'connected' | 'cancelled' | 'failed') => ({
        statusCode: 302,
        headers: {
          Location: 'https://bharat-ai-video-agent-dsqvsv.v2.appdeploy.ai/?youtube=' + result,
          'Cache-Control': 'no-store',
        },
        body: '',
      });
      if (oauthError) return redirectToApp('cancelled');
      if (!code || !state) return redirectToApp('failed');
      const [pending] = await db.get<{ userId: string; expiresAt: number }>(
        'bharat_youtube_oauth_states',
        [state],
        { consistent: true }
      );
      if (!pending || pending.expiresAt < Date.now()) {
        return redirectToApp('failed');
      }
      await db.delete('bharat_youtube_oauth_states', [state]);
      try {
        const clientId = await secrets.readSecret('YOUTUBE_CLIENT_ID');
        const clientSecret = await secrets.readSecret('YOUTUBE_CLIENT_SECRET');
        const redirectUri = 'https://bharat-ai-video-agent-dsqvsv.v2.appdeploy.ai/api/youtube/oauth/callback';
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
          }).toString(),
        });
        const tokenData = await tokenResponse.json() as {
          refresh_token?: string;
          access_token?: string;
          error_description?: string;
        };
        if (!tokenResponse.ok || !tokenData.refresh_token) {
          return redirectToApp('failed');
        }
        const tokenId = 'yt_' + pending.userId.replace(/[^a-zA-Z0-9_-]/g, '_');
        const record = {
          id: tokenId,
          userId: pending.userId,
          refreshToken: tokenData.refresh_token,
          connectedAt: new Date().toISOString(),
        };
        const [existing] = await db.get<{ userId: string }>('bharat_youtube_connections', [tokenId], { consistent: true });
        if (existing) {
          const [updated] = await db.update('bharat_youtube_connections', [{ id: tokenId, record }]);
          if (!updated) return redirectToApp('failed');
        } else {
          const [created] = await db.tx.add('bharat_youtube_connections', [record]);
          if (!created) return redirectToApp('failed');
        }
        return redirectToApp('connected');
      } catch {
        return redirectToApp('failed');
      }
    },
  ],
  'POST /api/youtube/access-token': [
    requireAuth(),
    async ctx => {
      const tokenId = 'yt_' + ctx.user!.userId.replace(/[^a-zA-Z0-9_-]/g, '_');
      const [connection] = await db.get<{ userId: string; refreshToken?: string }>(
        'bharat_youtube_connections', [tokenId], { consistent: true }
      );
      if (!connection?.refreshToken || connection.userId !== ctx.user!.userId) {
        return error('Connect your YouTube account before uploading.', 409);
      }
      const names = await secrets.listSecretNames();
      if (!names.includes('YOUTUBE_CLIENT_ID') || !names.includes('YOUTUBE_CLIENT_SECRET')) {
        return error('YouTube OAuth credentials are not configured.', 409);
      }
      try {
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: await secrets.readSecret('YOUTUBE_CLIENT_ID'),
            client_secret: await secrets.readSecret('YOUTUBE_CLIENT_SECRET'),
            refresh_token: connection.refreshToken,
            grant_type: 'refresh_token',
          }).toString(),
        });
        const tokenData = await tokenResponse.json() as { access_token?: string; expires_in?: number; error_description?: string };
        if (!tokenResponse.ok || !tokenData.access_token) {
          return error(tokenData.error_description || 'YouTube authorization expired. Reconnect your account.', 401);
        }
        return json({ accessToken: tokenData.access_token, expiresIn: tokenData.expires_in || 3600 });
      } catch {
        return error('Could not refresh YouTube authorization. Please retry.', 502);
      }
    },
  ],
  'GET /api/youtube/analytics': [
    requireAuth(),
    async ctx => {
      const tokenId = 'yt_' + ctx.user!.userId.replace(/[^a-zA-Z0-9_-]/g, '_');
      const [connection] = await db.get<{ userId: string; refreshToken?: string }>(
        'bharat_youtube_connections', [tokenId], { consistent: true }
      );
      if (!connection?.refreshToken || connection.userId !== ctx.user!.userId) {
        return error('Connect your YouTube account to view channel analytics.', 409);
      }
      const names = await secrets.listSecretNames();
      if (!names.includes('YOUTUBE_CLIENT_ID') || !names.includes('YOUTUBE_CLIENT_SECRET')) {
        return error('YouTube OAuth credentials are not configured.', 409);
      }
      try {
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: await secrets.readSecret('YOUTUBE_CLIENT_ID'),
            client_secret: await secrets.readSecret('YOUTUBE_CLIENT_SECRET'),
            refresh_token: connection.refreshToken,
            grant_type: 'refresh_token',
          }).toString(),
        });
        const tokenData = await tokenResponse.json() as { access_token?: string; error_description?: string };
        if (!tokenResponse.ok || !tokenData.access_token) return error(tokenData.error_description || 'YouTube authorization expired. Reconnect.', 401);
        const response = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true', {
          headers: { Authorization: 'Bearer ' + tokenData.access_token },
        });
        const data = await response.json() as { items?: Array<{ snippet?: { title?: string }; statistics?: { viewCount?: string; subscriberCount?: string; videoCount?: string } }>; error?: { message?: string } };
        if (!response.ok) return error(data.error?.message || 'YouTube analytics could not be loaded.', response.status);
        const channel = data.items?.[0];
        if (!channel) return error('No YouTube channel was found for this Google account.', 404);
        return json({
          channelTitle: channel.snippet?.title || 'YouTube channel',
          views: channel.statistics?.viewCount || '0',
          subscribers: channel.statistics?.subscriberCount || '0',
          videos: channel.statistics?.videoCount || '0',
        });
      } catch {
        return error('YouTube analytics request failed. Please retry.', 502);
      }
    },
  ],
  'GET /api/publishing': [
    requireAuth(),
    async ctx => {
      const result = await db.list<{ id: string; ownerId: string; scheduledAt?: string }>('bharat_publish_queue', {
        limit: 100,
        filter: { ownerId: ctx.user!.userId },
      });
      const items = result.items.sort((a, b) => (a.scheduledAt || '').localeCompare(b.scheduledAt || ''));
      return json({ items });
    },
  ],
  'POST /api/publishing': [
    requireAuth(),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const name = safeName(body.name);
      const platform = safeName(body.platform);
      const scheduledAt = typeof body.scheduledAt === 'string' ? body.scheduledAt : '';
      const scheduledTime = Date.parse(scheduledAt);
      if (!name) return error('Post title is required.', 400);
      const allowedPlatforms = ['YouTube', 'Instagram', 'TikTok', 'LinkedIn', 'X', 'Facebook', 'Pinterest', 'Threads', 'Reddit', 'Snapchat', 'Telegram', 'Slack', 'Discord', 'Mastodon', 'Bluesky'];
      if (!allowedPlatforms.includes(platform)) return error('Choose a supported platform.', 400);
      if (!scheduledAt || !Number.isFinite(scheduledTime) || scheduledTime <= Date.now()) return error('Choose a valid future schedule date.', 400);
      const item = {
        id: makeId(),
        ownerId: ctx.user!.userId,
        name,
        platform,
        scheduledAt: new Date(scheduledTime).toISOString(),
        notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 1000) : '',
        approvalStatus: 'Pending approval',
        status: 'Scheduled',
        createdAt: new Date().toISOString(),
      };
      const [saved] = await db.add('bharat_publish_queue', [item]);
      if (!saved) return error('Scheduled post could not be saved.', 500);
      return json({ item }, 201);
    },
  ],
  'PUT /api/publishing/:id': [
    requireAuth(),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const [existing] = await db.get<any>('bharat_publish_queue', [ctx.params.id], { consistent: true });
      if (!existing || existing.ownerId !== ctx.user!.userId) return error('Scheduled post not found.', 404);
      const approvalStatus = body.approvalStatus;
      if (!['Approved', 'Rejected', 'Pending approval'].includes(String(approvalStatus))) return error('Invalid approval status.', 400);
      const updated = { ...existing, approvalStatus: String(approvalStatus), updatedAt: new Date().toISOString() };
      const [ok] = await db.update('bharat_publish_queue', [{ id: ctx.params.id, record: updated }]);
      if (!ok) return error('Approval status could not be updated.', 500);
      return json({ item: updated });
    },
  ],
  'DELETE /api/publishing/:id': [
    requireAuth(),
    async ctx => {
      const [existing] = await db.get<any>('bharat_publish_queue', [ctx.params.id], { consistent: true });
      if (!existing || existing.ownerId !== ctx.user!.userId) return error('Scheduled post not found.', 404);
      const [deleted] = await db.delete('bharat_publish_queue', [ctx.params.id]);
      return json({ deleted: Boolean(deleted) });
    },
  ],

  'GET /api/settings': [
    requireAuth(),
    async ctx => {
      const id = 'user_' + ctx.user!.userId.replace(/[^a-zA-Z0-9_-]/g, '_');
      const [record] = await db.get<{ ownerId: string; settings: Record<string, unknown>; updatedAt: string }>('bharat_user_settings', [id], { consistent: true });
      const role = auth.hasScope(ctx.user!, 'admin') ? 'admin' : 'user';
      return json({ settings: record?.ownerId === ctx.user!.userId ? record.settings : {}, role, updatedAt: record?.updatedAt || null });
    },
  ],
  'PUT /api/settings': [
    requireAuth(),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const input = body?.settings;
      if (!input || typeof input !== 'object' || Array.isArray(input)) return error('Settings object is required.', 400);
      const clean: Record<string, string | boolean> = {};
      for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
        if (!userSettingKeys.has(key)) return error('Unknown setting: ' + key, 400);
        if (typeof value === 'boolean') clean[key] = value;
        else if (typeof value === 'string' && value.length <= 120) clean[key] = value;
        else return error('Invalid value for setting: ' + key, 400);
      }
      if (JSON.stringify(clean).length > 16000) return error('Settings payload is too large.', 413);
      const id = 'user_' + ctx.user!.userId.replace(/[^a-zA-Z0-9_-]/g, '_');
      const [existing] = await db.get<{ ownerId: string }>('bharat_user_settings', [id], { consistent: true });
      const record = { ownerId: ctx.user!.userId, settings: clean, updatedAt: new Date().toISOString() };
      if (existing) {
        const [updated] = await db.tx.update('bharat_user_settings', [{ id, record }], { patch: true });
        if (!updated) return error('Settings changed concurrently. Reload and try again.', 409);
      } else {
        const [created] = await db.tx.add('bharat_user_settings', [{ id, ...record }]);
        if (!created) return error('Settings record already exists. Reload and try again.', 409);
      }
      return json({ saved: true, settings: clean, updatedAt: record.updatedAt });
    },
  ],
  'GET /api/admin/settings': [
    requireAuth(),
    withScopes('admin'),
    async ctx => {
      const [record] = await db.get<{ settings: Record<string, boolean> }>('bharat_admin_settings', ['global'], { consistent: true });
      return json({ settings: record?.settings || { maintenanceMode: false, requirePluginReview: true } });
    },
  ],
  'PUT /api/admin/settings': [
    requireAuth(),
    withScopes('admin'),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const input = body?.settings;
      if (!input || typeof input !== 'object' || Array.isArray(input)) return error('Admin settings object is required.', 400);
      const source = input as Record<string, unknown>;
      if (Object.keys(source).some(key => !['maintenanceMode', 'requirePluginReview'].includes(key)) ||
          Object.values(source).some(value => typeof value !== 'boolean')) return error('Invalid admin settings.', 400);
      const [existing] = await db.get<{ settings: Record<string, boolean> }>('bharat_admin_settings', ['global'], { consistent: true });
      const settings = { maintenanceMode: source.maintenanceMode === true, requirePluginReview: source.requirePluginReview !== false };
      if (existing) {
        const [updated] = await db.tx.update('bharat_admin_settings', [{ id: 'global', record: { settings, updatedAt: new Date().toISOString() } }], { patch: true });
        if (!updated) return error('Admin settings could not be updated.', 500);
      } else {
        const [created] = await db.tx.add('bharat_admin_settings', [{ id: 'global', settings, updatedAt: new Date().toISOString() }]);
        if (!created) return error('Admin settings already exist. Reload and try again.', 409);
      }
      return json({ saved: true, settings });
    },
  ],

  'GET /api/health': [
    async () => json({ ok: true, app: 'Bharat AI Video Agent' }),
  ],
  'GET /api/security/status': [
    requireAuth(),
    async () => json({ authenticationRequired: true, ownerScopedData: true, serverSideSecrets: true, perUserRateLimits: true, uploadLimitMb: 4, uploadTypeValidation: true, securityLogs: true }),
  ],
  'GET /api/security/logs': [
    requireAuth(),
    async ctx => {
      const result = await db.list<{ ownerId: string; action: string; detail: string; createdAt: string }>('bharat_security_events', { limit: 30, filter: { ownerId: ctx.user!.userId } });
      return json({ items: result.items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
    },
  ],
  'GET /api/projects': [
    requireAuth(),
    async ctx =>
      json({ items: await listOwned('bharat_projects', ctx.user!.userId) }),
  ],
  'GET /api/plugins/integration-status': [
    requireAuth(),
    async () => {
      const names = await secrets.listSecretNames();
      const supported = ['CANVA_API_KEY','RUNWAY_API_KEY','HIGGSFIELD_API_KEY','YOUTUBE_CLIENT_ID','INSTAGRAM_ACCESS_TOKEN','FACEBOOK_PAGE_ACCESS_TOKEN','FIGMA_ACCESS_TOKEN','ELEVENLABS_API_KEY','GOOGLE_DRIVE_CLIENT_ID'];
      return json({ configured: supported.filter(name => names.includes(name)) });
    },
  ],
  'GET /api/plugins': [
    requireAuth(),
    async ctx =>
      json({ items: await listOwned('bharat_plugins', ctx.user!.userId) }),
  ],
  'GET /api/skills': [
    requireAuth(),
    async ctx =>
      json({ items: await listOwned('bharat_skills', ctx.user!.userId) }),
  ],
  'GET /api/assets': [
    requireAuth(),
    async ctx =>
      json({ items: await listOwned('bharat_assets', ctx.user!.userId) }),
  ],

  'POST /api/projects': [
    requireAuth(),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const name = safeName(body.name);
      if (!name) return error('A project topic is required.', 400);
      const item: WorkspaceItem = {
        id: makeId(),
        ownerId: ctx.user!.userId,
        name,
        language: safeName(body.language),
        format: safeName(body.format),
        duration: safeName(body.duration),
        status: 'Draft',
        createdAt: new Date().toISOString(),
      };
      const [id] = await db.add('bharat_projects', [item]);
      if (!id) return error('Could not save project.', 500);
      return json({ item: { ...item, id } }, 201);
    },
  ],

  'POST /api/plugins': [
    requireAuth(),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const name = safeName(body.name);
      if (!name) return error('Plugin name is required.', 400);
      const item: WorkspaceItem = {
        id: makeId(),
        ownerId: ctx.user!.userId,
        name,
        description: safeName(body.description),
        status: 'Disabled',
        kind: 'custom',
        createdAt: new Date().toISOString(),
      };
      const [id] = await db.add('bharat_plugins', [item]);
      if (!id) return error('Could not save plugin.', 500);
      return json({ item: { ...item, id } }, 201);
    },
  ],

  'POST /api/skills': [
    requireAuth(),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const name = safeName(body.name);
      if (!name) return error('Skill name is required.', 400);
      const item: WorkspaceItem = {
        id: makeId(),
        ownerId: ctx.user!.userId,
        name,
        description: safeName(body.description),
        status: 'Disabled',
        kind: 'custom',
        createdAt: new Date().toISOString(),
      };
      const [id] = await db.add('bharat_skills', [item]);
      if (!id) return error('Could not save skill.', 500);
      return json({ item: { ...item, id } }, 201);
    },
  ],

  'PUT /api/plugins/:id': [
    requireAuth(),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const [existing] = await db.get<WorkspaceItem>(
        'bharat_plugins',
        [ctx.params.id],
        { consistent: true }
      );
      if (!existing || existing.ownerId !== ctx.user!.userId)
        return error('Plugin not found.', 404);
      const status = body.status === 'Enabled' ? 'Enabled' : 'Disabled';
      const settings = body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)
        ? body.settings as Record<string, unknown>
        : (existing as any).settings;
      const updated = { ...existing, status, settings };
      const ok = await db.update('bharat_plugins', [
        { id: ctx.params.id, record: updated },
      ]);
      if (!ok[0]) return error('Could not update plugin.', 500);
      return json({ item: updated });
    },
  ],

  'PUT /api/skills/:id': [
    requireAuth(),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const [existing] = await db.get<WorkspaceItem>(
        'bharat_skills',
        [ctx.params.id],
        { consistent: true }
      );
      if (!existing || existing.ownerId !== ctx.user!.userId)
        return error('Skill not found.', 404);
      const updated = {
        ...existing,
        status: body.status === 'Enabled' ? 'Enabled' : 'Disabled',
      };
      const ok = await db.update('bharat_skills', [
        { id: ctx.params.id, record: updated },
      ]);
      if (!ok[0]) return error('Could not update skill.', 500);
      return json({ item: updated });
    },
  ],

  'DELETE /api/plugins/:id': [
    requireAuth(),
    async ctx => {
      const [existing] = await db.get<WorkspaceItem>(
        'bharat_plugins',
        [ctx.params.id],
        { consistent: true }
      );
      if (!existing || existing.ownerId !== ctx.user!.userId)
        return error('Plugin not found.', 404);
      const ok = await db.delete('bharat_plugins', [ctx.params.id]);
      return json({ deleted: Boolean(ok[0]) });
    },
  ],

  'DELETE /api/skills/:id': [
    requireAuth(),
    async ctx => {
      const [existing] = await db.get<WorkspaceItem>(
        'bharat_skills',
        [ctx.params.id],
        { consistent: true }
      );
      if (!existing || existing.ownerId !== ctx.user!.userId)
        return error('Skill not found.', 404);
      const ok = await db.delete('bharat_skills', [ctx.params.id]);
      return json({ deleted: Boolean(ok[0]) });
    },
  ],

  'POST /api/packages': [
    requireAuth(),
    rateLimit('package_upload', 5, 600_000),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const filename = safeName(body.filename);
      const contentBase64 =
        typeof body.contentBase64 === 'string' ? body.contentBase64 : '';
      if (!filename.toLowerCase().endsWith('.zip') || !contentBase64)
        return error('A ZIP file is required.', 400);
      if (!contentBase64.startsWith('UEsDB') && !contentBase64.startsWith('UEsFBg') && !contentBase64.startsWith('UEsH'))
        return error('The uploaded file does not have a valid ZIP signature.', 400);
      if (contentBase64.length > 5_300_000)
        return error(
          'ZIP package is too large. The cloud gateway supports files up to 4 MB in this version.',
          413
        );
      const id = makeId();
      const path = 'users/' + ctx.user!.userId + '/packages/' + id + '.zip';
      const [ok] = await storage.write([
        { path, content: contentBase64, contentType: 'application/zip' },
      ]);
      if (!ok) return error('Cloud package storage failed.', 500);
      const item: WorkspaceItem = {
        id,
        ownerId: ctx.user!.userId,
        name: filename,
        filename,
        size: Number(body.size) || 0,
        path,
        status: 'Stored for review',
        kind: 'package',
        createdAt: new Date().toISOString(),
      };
      const [saved] = await db.add('bharat_assets', [item]);
      if (!saved) return error('Package metadata could not be saved.', 500);
      return json({ item }, 201);
    },
  ],

  'POST /api/assets': [
    requireAuth(),
    rateLimit('media_upload', 10, 600_000),
    async ctx => {
      const body = ctx.body as Record<string, unknown>;
      const filename = safeName(body.filename);
      const contentBase64 =
        typeof body.contentBase64 === 'string' ? body.contentBase64 : '';
      if (!filename || !contentBase64) return error('A file is required.', 400);
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(contentBase64)) return error('Invalid file encoding.', 400);
      const contentType = safeName(body.contentType) || 'application/octet-stream';
      if (!/^(image\/(png|jpeg|webp|gif)|video\/(mp4|webm|quicktime)|audio\/(mpeg|mp4|wav|ogg)|application\/(pdf|zip|octet-stream))$/.test(contentType)) return error('This file type is not allowed.', 415);
      if (contentBase64.length > 5_300_000)
        return error('File is too large. The cloud gateway supports files up to 4 MB in this version.', 413);
      const id = makeId();
      const path = 'users/' + ctx.user!.userId + '/media/' + id;
      const [ok] = await storage.write([
        {
          path,
          content: contentBase64,
          contentType,
        },
      ]);
      if (!ok) return error('Cloud media storage failed.', 500);
      const item: WorkspaceItem = {
        id,
        ownerId: ctx.user!.userId,
        name: filename,
        filename,
        size: Number(body.size) || 0,
        path,
        status: 'Stored',
        kind: 'media',
        createdAt: new Date().toISOString(),
      };
      const [saved] = await db.add('bharat_assets', [item]);
      if (!saved) return error('Media metadata could not be saved.', 500);
      return json({ item }, 201);
    },
  ],
});
