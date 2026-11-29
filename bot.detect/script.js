// ========== CONFIGURATION ==========
const WORKER_URL = 'https://trackerworkerv2.lugangxyz.workers.dev/verify';
const IP_CHECK_URL = 'https://trackerworkerv2.lugangxyz.workers.dev/check-ip';

//const DEFAULT_REDIRECT_URL = 'https://glhpmr9.ladysearchs.com/xv7hcug';
const DEFAULT_REDIRECT_URL = 'https://d2027.valentineromance.mom/?s1=lgx1';


// Base URL used when the bucket host contains the tag "abc".
// The `email=` query parameter is replaced with the value after "#" in the current URL.
const TAG_ABC_REDIRECT_URL = 'https://vvw676.rientsplay.com/?s1=upg10&email=zito.calderon@gmail.com&s3=k16p2';

// Tag we look for in the bucket host to trigger the special redirect
const TARGET_TAG = 'abc';

// For emailencode links the mailer ALWAYS appends camp_code + page_id = 4 hex chars
// (page_id '00' when absent). Fixed length so the suffix can be stripped reliably.
const EMAIL_SUFFIX_LEN = 4;

// Camp code FF (255) marks an unsubscribe link
const UNSUB_CAMP_CODE = 255;

// ========== GLOBAL STATE ==========
let userCountry = '';
let parsedTag = null;          // tag extracted from the bucket host (or null)
let parsedBucketHost = null;   // full bucket hostname, for logging

// ========== AVATAR LIST (Rotated randomly on load) ==========
const AVATAR_LIST = [
    'https://cdn.jsdelivr.net/gh/HamiguaLu/jslib/bot.detect/avatar/1.webp',
    'https://cdn.jsdelivr.net/gh/HamiguaLu/jslib/bot.detect/avatar/2.webp',
    'https://cdn.jsdelivr.net/gh/HamiguaLu/jslib/bot.detect/avatar/3.webp',
];

// ========== LOCALIZATION ==========
const TRANSLATIONS = {
    en: {
        headline: 'Access restricted to 18+ only!',
        subtitle: 'This website contains adult content. Please confirm your age to view and connect with profiles near you.',
        buttonText: 'I am 18+ · Confirm',
        buttonLoading: 'Verifying...',
        footer1: '✓ Over 18',
        footer2: '✓ 100% Discreet',
        footer3: '✓ Real profiles',
        unsubHeadline: 'You have been unsubscribed',
        unsubMessage: 'Your email will be removed from our list within 24 hours. You will not receive any more emails from us.'
    },
    sv: {
        headline: 'Åtkomst begränsad till 18+ endast!',
        subtitle: 'Denna webbplats innehåller vuxet innehåll. Vänligen bekräfta din ålder för att visa och ansluta till profiler nära dig.',
        buttonText: 'Jag är 18+ · Bekräfta',
        buttonLoading: 'Verifierar...',
        footer1: '✓ Över 18 år',
        footer2: '✓ 100% Diskret',
        footer3: '✓ Äkta profiler',
        unsubHeadline: 'Du har avprenumererat',
        unsubMessage: 'Din e-post kommer att tas bort från vår lista inom 24 timmar. Du kommer inte att få fler e-postmeddelanden från oss.'
    },
    de: {
        headline: 'Zugang nur für 18+!',
        subtitle: 'Diese Website enthält Inhalte für Erwachsene. Bitte bestätigen Sie Ihr Alter, um Profile in Ihrer Nähe anzuzeigen und zu verbinden.',
        buttonText: 'Ich bin 18+ · Bestätigen',
        buttonLoading: 'Überprüfung läuft...',
        footer1: '✓ Über 18',
        footer2: '✓ 100% Diskret',
        footer3: '✓ Echte Profile',
        unsubHeadline: 'Sie wurden abgemeldet',
        unsubMessage: 'Ihre E-Mail-Adresse wird innerhalb von 24 Stunden aus unserer Liste entfernt. Sie erhalten keine weiteren E-Mails von uns.'
    },
    da: {
        headline: 'Adgang begrænset til 18+ kun!',
        subtitle: 'Denne hjemmeside indeholder voksenindhold. Bekræft venligst din alder for at se og forbinde med profiler nær dig.',
        buttonText: 'Jeg er 18+ · Bekræft',
        buttonLoading: 'Verificerer...',
        footer1: '✓ Over 18',
        footer2: '✓ 100% Diskret',
        footer3: '✓ Ægte profiler',
        unsubHeadline: 'Du er blevet afmeldt',
        unsubMessage: 'Din e-mail vil blive fjernet fra vores liste inden for 24 timer. Du vil ikke modtage flere e-mails fra os.'
    },
    no: {
        headline: 'Tilgang begrenset til 18+ kun!',
        subtitle: 'Dette nettstedet inneholder voksent innhold. Vennligst bekreft alderen din for å se og koble til profiler nær deg.',
        buttonText: 'Jeg er 18+ · Bekreft',
        buttonLoading: 'Verifiserer...',
        footer1: '✓ Over 18',
        footer2: '✓ 100% Diskret',
        footer3: '✓ Ekte profiler',
        unsubHeadline: 'Du har blitt avmeldt',
        unsubMessage: 'E-postadressen din vil bli fjernet fra listen vår innen 24 timer. Du vil ikke motta flere e-poster fra oss.'
    },
    fi: {
        headline: 'Pääsy rajoitettu vain 18+!',
        subtitle: 'Tämä verkkosivusto sisältää aikuisille tarkoitettua sisältöä. Vahvista ikäsi nähdäksesi ja muodostaaksesi yhteyden lähelläsi oleviin profiileihin.',
        buttonText: 'Olen 18+ · Vahvista',
        buttonLoading: 'Vahvistetaan...',
        footer1: '✓ Yli 18',
        footer2: '✓ 100% Diskret',
        footer3: '✓ Aitoja profiileja',
        unsubHeadline: 'Sinut on poistettu postituslistalta',
        unsubMessage: 'Sähköpostiosoitteesi poistetaan listaltamme 24 tunnin kuluessa. Et saa enää sähköpostiviestejä meiltä.'
    }
};



// Get browser language
function getBrowserLanguage() {
    const lang = navigator.language || navigator.languages?.[0] || 'en';
    const langCode = lang.split('-')[0].toLowerCase();
    const supported = ['en', 'sv', 'de', 'da', 'no', 'fi'];
    return supported.includes(langCode) ? langCode : 'en';
}

// Get translations for current language
function getTranslations() {
    const lang = getBrowserLanguage();
    return TRANSLATIONS[lang] || TRANSLATIONS.en;
}

// Extract fragment data from URL hash (#in=... or #usr=...)
function getFragmentData() {
    const hash = window.location.hash.substring(1);
    if (!hash) return '';

    try {
        const params = new URLSearchParams(hash);
        if (params.has('in')) return params.get('in');
        if (params.has('usr')) return params.get('usr');
    } catch(e) {}

    return hash;
}

// ========== BUCKET TAG PARSING ==========
//
// Bucket name format (generated by the deployer):
//     <offset digit 0-5> <tag_len digit 1-3> <offset random chars> <tag> <tail>
// e.g. "03abcvltr6ywa82g6h9f"
//       ^^ offset=0, tag_len=3, skip 0 chars, read 3 -> "abc"
//
// We only attempt this when the host looks like a GCS virtual-hosted bucket:
//     <bucket>.storage.googleapis.com
//
function parseTagFromHost(hostname) {
    try {
        if (!hostname) return null;

        // Only inspect GCS virtual-hosted bucket hosts
        const suffix = '.storage.googleapis.com';
        if (!hostname.toLowerCase().endsWith(suffix)) return null;

        const bucketName = hostname.substring(0, hostname.length - suffix.length);
        if (!bucketName) return null;

        // Need at least the two metadata digits
        if (bucketName.length < 2) return null;

        const offset = parseInt(bucketName[0], 10);
        const tagLen = parseInt(bucketName[1], 10);

        if (isNaN(offset) || offset < 0 || offset > 9) return null;
        if (isNaN(tagLen) || tagLen < 1 || tagLen > 9) return null;

        const tagStart = 2 + offset;
        const tagEnd = tagStart + tagLen;
        if (tagEnd > bucketName.length) return null;

        const tag = bucketName.substring(tagStart, tagEnd);

        console.log(`[TagParse] Bucket: ${bucketName} -> offset=${offset}, tagLen=${tagLen}, tag="${tag}"`);
        return tag;
    } catch (e) {
        console.error('[TagParse] Error parsing tag:', e);
        return null;
    }
}

// Read the raw value after "#" from the current URL (no URLSearchParams parsing)
function getHashRawValue() {
    const hash = window.location.hash;
    if (!hash || hash === '#') return '';
    return hash.substring(1);
}

// Build the tag redirect URL by replacing the `email=` parameter in the base URL
// with the value after "#" in the current URL. All other params are preserved.
// NOTE: the email is inserted RAW (no URLSearchParams) so '@' stays as '@'.
function buildTagRedirectUrl(baseUrl, hashValue) {
    try {
        if (!hashValue) {
            console.log('[Redirect] No hash value - keeping base URL email param');
            return baseUrl;
        }

        // Decode in case the email was URL-encoded in the hash
        let emailValue = hashValue;
        try {
            emailValue = decodeURIComponent(hashValue);
        } catch (e) {
            // leave as-is if decode fails
        }

        console.log(`[Redirect] Replaced email param with: ${emailValue}`);

        // Replace existing email= param if present, otherwise append (raw, no re-encoding)
        if (/([?&])email=[^&]*/.test(baseUrl)) {
            return baseUrl.replace(/([?&])email=[^&]*/, `$1email=${emailValue}`);
        }
        const sep = baseUrl.includes('?') ? '&' : '?';
        return `${baseUrl}${sep}email=${emailValue}`;
    } catch (e) {
        console.error('[Redirect] Failed to build tag redirect URL:', e);
        return baseUrl;
    }
}

// Parse fragment data. Supports:
//   md5sum:      32 hex = md5 | 34 hex = md5+camp | 36 hex = md5+camp+page
//   emailencode: url_encode(email) + camp(2 hex) + page(2 hex), still percent-encoded
function parseFragmentData(fragmentData) {
    if (!fragmentData || typeof fragmentData !== 'string') {
        return { isValid: false, reason: 'no data' };
    }

    const hexRegex = /^[0-9a-fA-F]+$/;

    if (hexRegex.test(fragmentData)) {
        if (fragmentData.length === 34 || fragmentData.length === 36) {
            const hasPageId = fragmentData.length === 36;
            const campCodeHex = fragmentData.substring(32, 34);
            const pageIdHex = hasPageId ? fragmentData.substring(34, 36) : null;
            return {
                format: 'md5sum', isValid: true, fullData: fragmentData,
                md5: fragmentData.substring(0, 32),
                campCodeHex: campCodeHex,
                campCodeDecimal: parseInt(campCodeHex, 16),
                pageIdHex: pageIdHex,
                pageIdDecimal: pageIdHex ? parseInt(pageIdHex, 16) : null
            };
        }
        if (fragmentData.length === 32) {
            return { format: 'md5sum', isValid: true, fullData: fragmentData,
                     md5: fragmentData, campCodeHex: null, campCodeDecimal: null,
                     pageIdHex: null, pageIdDecimal: null };
        }
        return { isValid: false, reason: `bad hex length: ${fragmentData.length}` };
    }

    // emailencode: strip fixed 4-char suffix, decode the email
    if (fragmentData.length > EMAIL_SUFFIX_LEN) {
        const suffix = fragmentData.slice(-EMAIL_SUFFIX_LEN);
        if (hexRegex.test(suffix)) {
            const encodedEmail = fragmentData.slice(0, -EMAIL_SUFFIX_LEN);
            let email = encodedEmail;
            try { email = decodeURIComponent(encodedEmail); } catch (e) { /* keep encoded */ }
            return {
                format: 'emailencode', isValid: true, fullData: fragmentData,
                emailEncoded: encodedEmail, email: email,
                campCodeHex: suffix.substring(0, 2),
                campCodeDecimal: parseInt(suffix.substring(0, 2), 16),
                pageIdHex: suffix.substring(2, 4),
                pageIdDecimal: parseInt(suffix.substring(2, 4), 16)
            };
        }
    }

    return { isValid: false, reason: 'unrecognized format' };
}

// Returns true when the parsed fragment carries the unsubscribe camp code (FF).
function isUnsubscribeLink(parsed) {
    return parsed
        && parsed.isValid
        && typeof parsed.campCodeDecimal === 'number'
        && parsed.campCodeDecimal === UNSUB_CAMP_CODE;
}

// Extract the clean email for the default redirect URL.
// Returns null when the hash holds no email (md5sum links).
function getExtractedEmail() {
    const parsed = parseFragmentData(getFragmentData());
    return parsed.format === 'emailencode' ? parsed.email : null;
}

// Pick the redirect URL based on country
// - US (United States) -> DEFAULT_REDIRECT_URL
// - SE (Sweden)        -> se_REDIRECT_URL
// - CH (Switzerland)   -> ch_REDIRECT_URL
// - DE (Germany)       -> de_REDIRECT_URL
// - Anything else      -> no_REDIRECT_URL (Norway is the fallback)
function getRedirectUrl() {
    const country = (userCountry || '').toUpperCase();

    // Append the extracted email (emailencode links only; md5sum links have no
    // email in the hash, so the param is simply omitted for them).
    // NOTE: email is appended RAW (no URLSearchParams) so '@' stays as '@'.
    const withEmail = (baseUrl) => {
        const email = getExtractedEmail();
        if (!email) return baseUrl;
        const sep = baseUrl.includes('?') ? '&' : '?';
        return `${baseUrl}${sep}email=${email}`;
    };

    if (country === 'US') return withEmail(DEFAULT_REDIRECT_URL);

    return withEmail(DEFAULT_REDIRECT_URL);

    if (country === 'SE') return withEmail(se_REDIRECT_URL);
    if (country === 'CH') return withEmail(ch_REDIRECT_URL);
    if (country === 'DE') return withEmail(de_REDIRECT_URL);
    return withEmail(no_REDIRECT_URL);
}

// Resolve the final redirect URL.
// If the bucket host contained the target tag ("abc"), take TAG_ABC_REDIRECT_URL
// as the base and replace its `email=` param with the value after "#".
// Otherwise use the normal country-based URL.
function getFinalRedirectUrl() {
    if (parsedTag && parsedTag.toLowerCase() === TARGET_TAG.toLowerCase()) {
        const hashValue = getHashRawValue();
        return buildTagRedirectUrl(TAG_ABC_REDIRECT_URL, hashValue);
    }
    return getRedirectUrl();
}

// POST to the Cloudflare worker. Returns the parsed JSON result, or null on failure.
// Does NOT redirect. Caller decides what to do next.
async function submitToCloudflare(userData, extra = {}) {
    try {
        const response = await fetch(WORKER_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fragmentData: userData,
                screenSize: `${screen.width}x${screen.height}`,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                timestamp: Date.now(),
                tag: parsedTag,
                bucketHost: parsedBucketHost,
                ...extra
            })
        });
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('[CF] Submit failed:', error);
        return null;
    }
}

// Normal flow: submit, then redirect (country-based or tag-based).
async function sendToCloudflareAndRedirect(userData) {
    await submitToCloudflare(userData);
    const finalUrl = getFinalRedirectUrl();
    window.location.href = finalUrl;
}

// Select a random avatar
function getRandomAvatarUrl() {
    if (!AVATAR_LIST || AVATAR_LIST.length === 0) return '';
    const randomIndex = Math.floor(Math.random() * AVATAR_LIST.length);
    return AVATAR_LIST[randomIndex];
}

// Apply camp code styling (placeholder)
function applyCampCodeStyling(campCodeData) {
    if (!campCodeData || !campCodeData.isValid) return;
    const campValue = campCodeData.campCodeDecimal;
    console.log(`[CampCode Styling] Skulle applicera stilar för camp-kod: ${campValue}`);
}

// ========== IP CHECK ==========

// Check if IP is in filter list. Returns { blocked, country } object.
async function checkIPBlocked() {
    try {
        console.log('[IP Check] Checking IP...');
        const response = await fetch(IP_CHECK_URL);
        const data = await response.json();

        console.log('[IP Check] Result:', data);
        console.log(`[IP Check] Country: ${data.country}`);

        if (data.blocked) {
            console.log(`[IP Check] IP is BLOCKED - Company: ${data.company}, Range: ${data.matchedRange}`);
        } else {
            console.log('[IP Check] IP is NOT blocked');
        }

        return {
            blocked: !!data.blocked,
            country: (data.country || '').toUpperCase()
        };
    } catch (error) {
        console.error('[IP Check] Failed:', error);
        return { blocked: false, country: '' };
    }
}

// ========== FINGERPRINTJS INTEGRATION ==========

// Load FingerprintJS from CDN
function loadFingerprintJS() {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/gh/HamiguaLu/jslib/bot.detect/fp.min.js';
        script.onload = () => {
            console.log('[FingerprintJS] Loaded successfully');
            resolve();
        };
        script.onerror = () => {
            console.log('[FingerprintJS] Failed to load');
            reject(new Error('Failed to load FingerprintJS'));
        };
        document.head.appendChild(script);
    });
}

// Check Fingerprint. Returns TRUE if this looks like a bot (or if we can't tell),
// FALSE only if we are confident it is a real human.
async function checkFingerprintIsBot() {
    try {
        if (typeof FingerprintJS === 'undefined') {
            console.log('[FingerprintJS] Not available - treating as bot');
            return true;
        }

        console.log('[FingerprintJS] Generating fingerprint...');
        const fp = await FingerprintJS.load();
        const result = await fp.get();

        console.log('[FingerprintJS] Confidence score:', result.confidence.score);

        if (result.confidence.score > 0.8) {
            console.log('[FingerprintJS] High confidence (> 0.8) - treating as bot');
            return true;
        } else {
            console.log('[FingerprintJS] Low confidence (<= 0.8) - treating as human');
            return false;
        }
    } catch (error) {
        console.error('[FingerprintJS] Error - treating as bot:', error);
        return true;
    }
}

// ========== UI FUNCTIONS ==========

// Show a simple confirmation screen for unsubscribe links (camp code FF).
// No redirect. (Cloudflare submission already happened on click.)
function showUnsubscribeScreen() {
    const app = document.getElementById('app');
    if (!app) return;

    const t = getTranslations();

    app.innerHTML = `
        <div class="verification-card">
            <div class="brand-headline">
                <h2>${t.unsubHeadline}</h2>
                <p>${t.unsubMessage}</p>
            </div>
        </div>
    `;
}

// Create and show verification button.
// isUnsub = true  -> button label "Unsub", click submits to CF then shows
//                    the unsubscribe confirmation screen (NO redirect).
// isUnsub = false -> normal 18+ button, click submits to CF then redirects.
function createVerificationButton(isUnsub = false) {
    const app = document.getElementById('app');
    if (!app) return;

    const fragmentData = getFragmentData();
    const t = getTranslations();

    const campCodeData = parseFragmentData(fragmentData);
    applyCampCodeStyling(campCodeData);

    const cardHtml = `
        <div class="verification-card">
            <div class="brand-headline">
                <h2>${t.headline}</h2>
                <p>${t.subtitle}</p>
            </div>

            <div id="button-mount"></div>

            <div class="footer-note">
                <span>${t.footer1}</span>
                <span>${t.footer2}</span>
                <span>${t.footer3}</span>
            </div>
        </div>
    `;

    app.innerHTML = cardHtml;

    const mountPoint = document.getElementById('button-mount');
    if (!mountPoint) return;

    const chosenAvatar = getRandomAvatarUrl();
    const avatarContainer = document.createElement('div');
    avatarContainer.className = 'avatar-container';
    avatarContainer.innerHTML = `
        <div class="avatar-wrapper">
            <img class="avatar-img" src="${chosenAvatar}" alt="Verifierad profil">
        </div>
    `;
    mountPoint.parentNode.insertBefore(avatarContainer, mountPoint);

    const shadowHost = document.createElement('div');
    shadowHost.style.display = 'flex';
    shadowHost.style.alignItems = 'center';
    shadowHost.style.justifyContent = 'center';
    mountPoint.appendChild(shadowHost);

    const shadowRoot = shadowHost.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
        .cf-button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 14px;
            background: #0f172a;
            border: none;
            border-radius: 60px;
            padding: 16px 40px;
            font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
            font-size: 1.05rem;
            font-weight: 700;
            color: white;
            cursor: pointer;
            transition: all 0.2s ease;
            box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.3), 0 4px 8px rgba(0, 0, 0, 0.04);
            letter-spacing: -0.1px;
            width: auto;
            min-width: 320px;
        }
        .cf-button:hover {
            background: #1e293b;
            transform: translateY(-1px);
            box-shadow: 0 14px 30px -8px rgba(15, 23, 42, 0.4);
        }
        .cf-button:active {
            transform: translateY(1px);
            box-shadow: 0 6px 14px -5px rgba(15, 23, 42, 0.3);
        }
        .cf-icon {
            font-size: 1.25rem;
            display: inline-flex;
            align-items: center;
        }
        .cf-checkbox {
            width: 20px;
            height: 20px;
            background: rgba(255,255,255,0.15);
            border: 2px solid rgba(255,255,255,0.6);
            border-radius: 30px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            transition: 0.15s;
        }
        .cf-spinner {
            width: 20px;
            height: 20px;
            border: 2px solid rgba(255,255,255,0.3);
            border-top-color: white;
            border-radius: 50%;
            animation: spin 0.65s linear infinite;
        }
        @keyframes spin {
            to { transform: rotate(360deg); }
        }
        .cf-text {
            font-weight: 600;
        }
        .cf-button.loading {
            opacity: 0.9;
            cursor: wait;
        }
    `;

    const buttonLabel = isUnsub ? 'Unsub' : t.buttonText;

    const button = document.createElement('div');
    button.className = 'cf-button';
    button.innerHTML = `
        <span class="cf-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
        </span>
        <div class="cf-checkbox"></div>
        <span class="cf-text">${buttonLabel}</span>
    `;

    shadowRoot.appendChild(style);
    shadowRoot.appendChild(button);

    let clicked = false;

    button.addEventListener('click', async function() {
        if (clicked) return;
        clicked = true;

        const iconSpan = button.querySelector('.cf-icon');
        const checkboxDiv = button.querySelector('.cf-checkbox');
        const textSpan = button.querySelector('.cf-text');

        if (iconSpan) iconSpan.style.opacity = '0.5';
        if (checkboxDiv) {
            checkboxDiv.classList.remove('cf-checkbox');
            checkboxDiv.classList.add('cf-spinner');
        }
        if (textSpan) textSpan.textContent = t.buttonLoading;

        button.style.cursor = 'not-allowed';
        button.style.opacity = '0.9';
        button.style.transform = 'none';

        const userData = getFragmentData();

        if (isUnsub) {
            // Unsub: submit to CF (same payload as normal), then show confirmation.
            // NEVER redirect.
            await submitToCloudflare(userData);
            showUnsubscribeScreen();
            return;
        }

        // Normal: submit + redirect
        await sendToCloudflareAndRedirect(userData);
    });
}

// ========== MAIN APP INITIALIZATION (PARALLEL) ==========

async function initApp() {
    console.log('[App] Initializing...');

    const fragmentData = getFragmentData();
    const parsedFragment = parseFragmentData(fragmentData);
    const isUnsub = isUnsubscribeLink(parsedFragment);

    if (isUnsub) {
        console.log('[App] Unsubscribe link detected (camp code FF)');
    }

    // ========== PARSE BUCKET TAG ==========
    // If the current host is a GCS bucket host, extract the embedded tag.
    parsedBucketHost = window.location.hostname;
    parsedTag = parseTagFromHost(parsedBucketHost);

    if (parsedTag) {
        console.log(`[App] Parsed tag from bucket host: "${parsedTag}"`);
    } else {
        console.log('[App] No tag parsed from host');
    }

    // ========== RUN BOTH CHECKS IN PARALLEL ==========
    console.log('[App] Running IP check and FingerprintJS in parallel...');

    const [ipResult, isBot] = await Promise.all([
        checkIPBlocked(),                          // IP check -> { blocked, country }
        loadFingerprintJS().then(() => {           // Load FP + check if bot
            return checkFingerprintIsBot();
        }).catch(() => {
            return true; // FP failed to load -> treat as bot
        })
    ]);

    const ipBlocked = ipResult.blocked;
    userCountry = ipResult.country;   // store globally for later use
    const isUS = userCountry === 'US';

    console.log(`[App] IP blocked: ${ipBlocked}, Country: ${userCountry}, isBot: ${isBot}, isUS: ${isUS}`);

    // ========== UNSUBSCRIBE PATH ==========
    // Always show the "Unsub" button. On click: submit to CF (same payload as
    // normal) then show the unsubscribe confirmation screen. No redirect.
    if (isUnsub) {
        console.log('[App] Unsub - showing "Unsub" button (no auto-submit, no redirect)');
        createVerificationButton(true);
        return;
    }

    // ========== NORMAL PATH ==========
    // Rule:
    //   - US visitors                 -> ALWAYS show button (click -> DEFAULT_REDIRECT_URL)
    //   - IP blocked OR bot detected  -> show button (click -> country-based URL or tag-based)
    //   - Otherwise (clean+human+non-US) -> auto-redirect (country-based URL or tag-based)

    if (isUS || ipBlocked || isBot) {
        console.log('[App] IP blocked or bot detected - showing button');
        createVerificationButton(false);
        return;
    }

    // Clean IP + human + non-US -> auto redirect
    console.log('[App] Clean IP + human + non-US - auto-redirecting');
    await sendToCloudflareAndRedirect(fragmentData);
}

// Start application when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);