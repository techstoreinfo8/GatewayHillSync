
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Temporary single-use OAuth state storage.
// Both login and callback must reach the same backend instance.
const pendingStates = new Map();

const REDIRECT_URI =
  'https://gatewayhill-sync-backend.onrender.com/api/instagram/callback';

const GRAPH_VERSION = 'v27.0';

router.get('/login', (req, res) => {
  const appId = process.env.META_APP_ID;
  const configId = process.env.META_LOGIN_CONFIG_ID;

  if (!appId || !configId || !process.env.META_APP_SECRET) {
    return res.status(500).json({
      success: false,
      message: 'Instagram Meta credentials are not configured.',
    });
  }

  const state = crypto.randomBytes(32).toString('hex');

  // Remove expired states.
  for (const [key, createdAt] of pendingStates.entries()) {
    if (Date.now() - createdAt > 10 * 60 * 1000) {
      pendingStates.delete(key);
    }
  }

  pendingStates.set(state, Date.now());

  const loginUrl = new URL('https://www.facebook.com/dialog/oauth');

  loginUrl.searchParams.set('client_id', appId);
  loginUrl.searchParams.set('config_id', configId);
  loginUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  loginUrl.searchParams.set('response_type', 'code');
  loginUrl.searchParams.set('state', state);
  loginUrl.searchParams.set('display', 'popup');
  loginUrl.searchParams.set('override_default_response_type', 'true');
  loginUrl.searchParams.set('prompt', 'login');

  return res.redirect(loginUrl.toString());
});

router.get('/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.status(400).send('Instagram login was cancelled or denied.');
    }

    if (
      typeof state !== 'string' ||
      !pendingStates.has(state)
    ) {
      return res.status(400).send('Invalid or expired login state.');
    }

    // Consume the state so it cannot be reused.
    pendingStates.delete(state);

    if (typeof code !== 'string' || !code) {
      return res.status(400).send('Authorization code is missing.');
    }

    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;

    if (!appId || !appSecret) {
      return res.status(500).send('Meta credentials are not configured.');
    }

    const tokenUrl = new URL(
      `https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`
    );

    tokenUrl.searchParams.set('client_id', appId);
    tokenUrl.searchParams.set('client_secret', appSecret);
    tokenUrl.searchParams.set('redirect_uri', REDIRECT_URI);
    tokenUrl.searchParams.set('code', code);

    const response = await fetch(tokenUrl, {
      signal: AbortSignal.timeout(15000),
    });

    const tokenData = await response.json();

    if (
      !response.ok ||
      !tokenData.access_token ||
      tokenData.error
    ) {
      console.error('Instagram token exchange failed:', {
        status: response.status,
        error: tokenData.error?.message || 'Unknown error',
      });

      return res.status(502).send(
        'Instagram authorization succeeded, but token exchange failed.'
      );
    }
    // Check which permissions Meta actually granted to this token.
    const permissionsUrl = new URL(
      `https://graph.facebook.com/${GRAPH_VERSION}/me/permissions`
    );

    permissionsUrl.searchParams.set(
      'access_token',
      tokenData.access_token
    );

    const permissionsResponse = await fetch(permissionsUrl, {
      signal: AbortSignal.timeout(15000),
    });

    const permissionsData = await permissionsResponse.json();

    console.log(
      'Instagram OAuth granted permissions:',
      (permissionsData.data || []).map(({ permission, status }) => ({
        permission,
        status,
      }))
    );
               // Verify that the new token can access the intended Instagram account.
    const accountUrl = new URL(
      `https://graph.facebook.com/${GRAPH_VERSION}/1059964716385667/owned_instagram_assets`
    );

    accountUrl.searchParams.set(
      'fields',
      'id,ig_user_id,ig_username'
    );
    accountUrl.searchParams.set(
      'access_token',
      tokenData.access_token
    );

    const accountResponse = await fetch(accountUrl, {
      signal: AbortSignal.timeout(15000),
    });

    const accountData = await accountResponse.json();

    const connectedAccount = accountData.data?.find(
      (account) =>
        account.ig_user_id === '17841450571741467' &&
        account.ig_username === 'chittoor.farms'
    );

    if (!accountResponse.ok || accountData.error || !connectedAccount) {
      console.error('Instagram account verification failed:', {
        status: accountResponse.status,
        error: accountData.error?.message || 'Expected account not found',
      });

      return res.status(502).send(
        'Instagram login succeeded, but access to @chittoor.farms could not be verified.'
      );
    }

    console.log('Verified Instagram account:', connectedAccount.ig_username);

    // Temporary storage for initial integration testing.
    // Render's filesystem is not persistent across all restarts/deploys.
    const tokenDirectory = path.join(__dirname, '../../.tokens');

    fs.mkdirSync(tokenDirectory, { recursive: true });

    const tokenFile = path.join(
      tokenDirectory,
      'instagram-token.json'
    );

    fs.writeFileSync(
      tokenFile,
      JSON.stringify({
        access_token: tokenData.access_token,
        token_type: tokenData.token_type || 'bearer',
        expires_in: tokenData.expires_in || null,
        connected_at: new Date().toISOString(),
      }, null, 2),
      { mode: 0o600 }
    );

    return res.status(200).send(
      'Instagram authorization successful. Access token stored securely on the backend.'
    );
  } catch (err) {
    console.error('Instagram callback error:', err.message);

    return res.status(500).send(
      'Unable to complete Instagram authorization.'
    );
  }
});

module.exports = router;
