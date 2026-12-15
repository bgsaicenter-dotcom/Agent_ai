import { cn } from '../../../utils/cn';

interface ConnectorLogoProps {
  slug: string;
  name: string;
  className?: string;
}

function normalizeBrandSlug(slug: string): string {
  const s = slug.toLowerCase().trim();
  if (s === 'postgres' || s.startsWith('postgresql')) return 'postgresql';
  if (s === 'mongo' || s.startsWith('mongodb')) return 'mongodb';
  if (s === 'google-cloud' || s === 'google-cloud-platform') return 'gcp';
  if (s === 'oracle-cloud' || s === 'oracle-cloud-infrastructure') return 'oci';
  if (s === 'amazon-web-services') return 'aws';
  if (s.includes('vercel')) return 'vercel';
  if (s.includes('github') && !s.includes('actions')) return 'github';
  if (s.includes('gmail')) return 'gmail';
  if (s.includes('slack')) return 'slack';
  if (s.includes('notion')) return 'notion';
  if (s.includes('figma')) return 'figma';
  if (s.includes('supabase')) return 'supabase';
  if (s.includes('cloudflare') && !s.includes('pages')) return 'cloudflare';
  return s;
}

export function ConnectorLogo({ slug, name, className }: ConnectorLogoProps) {
  const s = normalizeBrandSlug(slug);

  const renderMark = () => {
    switch (s) {
      case 'gmail':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#FFFFFF" />
            <path d="M7 12.5V25a1.5 1.5 0 0 0 1.5 1.5H11V16.8l7 5.2 7-5.2v9.7h2.5A1.5 1.5 0 0 0 29 25V12.5l-11 8.1-11-8.1Z" fill="#EA4335" />
            <path d="M7 12.5 11 15.4v11.1H8.5A1.5 1.5 0 0 1 7 25V12.5Z" fill="#4285F4" />
            <path d="M29 12.5 25 15.4v11.1h2.5A1.5 1.5 0 0 0 29 25V12.5Z" fill="#34A853" />
            <path d="M25 15.4V11l4 1.5-4 2.9Z" fill="#FBBC05" />
          </svg>
        );
      case 'microsoft-outlook':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0078D4" />
            <rect x="14" y="10" width="14" height="16" rx="2" fill="#50D9FF" fillOpacity="0.35" />
            <rect x="7" y="12" width="14" height="12" rx="2" fill="#FFFFFF" />
            <text x="14" y="21" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0078D4">O</text>
          </svg>
        );
      case 'slack':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#4A154B" />
            <rect x="11" y="15" width="6" height="2.6" rx="1.3" fill="#36C5F0" />
            <rect x="15" y="9" width="2.6" height="6" rx="1.3" fill="#36C5F0" />
            <rect x="19" y="11" width="2.6" height="6" rx="1.3" fill="#2EB67D" />
            <rect x="19" y="15" width="6" height="2.6" rx="1.3" fill="#2EB67D" />
            <rect x="19" y="19" width="6" height="2.6" rx="1.3" fill="#ECB22E" />
            <rect x="19" y="21" width="2.6" height="6" rx="1.3" fill="#ECB22E" />
            <rect x="11" y="19" width="6" height="2.6" rx="1.3" fill="#E01E5A" />
            <rect x="15" y="21" width="2.6" height="6" rx="1.3" fill="#E01E5A" />
          </svg>
        );
      case 'microsoft-teams':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#4B53BC" />
            <circle cx="23" cy="13" r="3" fill="#A6A9DC" />
            <rect x="10" y="12" width="12" height="13" rx="2.5" fill="#FFFFFF" />
            <text x="16" y="22" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#4B53BC">T</text>
          </svg>
        );
      case 'google-drive':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#FFFFFF" />
            <polygon points="15,9 21,9 28,21 22,21" fill="#FBBC05" />
            <polygon points="15,9 8,21 11,26 18,14" fill="#0F9D58" />
            <polygon points="11,26 25,26 28,21 14,21" fill="#4285F4" />
          </svg>
        );
      case 'google-calendar':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#FFFFFF" />
            <rect x="8" y="8" width="20" height="20" rx="3" fill="#4285F4" />
            <rect x="11" y="13" width="14" height="12" rx="1.5" fill="#FFFFFF" />
            <text x="18" y="22" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#4285F4">31</text>
          </svg>
        );
      case 'google-sheets':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0F9D58" />
            <rect x="10" y="10" width="16" height="16" rx="2" fill="#FFFFFF" fillOpacity="0.95" />
            <path d="M10 16h16M10 21h16M17 10v16" stroke="#0F9D58" strokeWidth="1.6" />
          </svg>
        );
      case 'google-docs':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#4285F4" />
            <rect x="11" y="12" width="14" height="2.4" rx="1.2" fill="#FFFFFF" />
            <rect x="11" y="17" width="14" height="2.4" rx="1.2" fill="#FFFFFF" />
            <rect x="11" y="22" width="9" height="2.4" rx="1.2" fill="#FFFFFF" />
          </svg>
        );
      case 'notion':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#18181B" />
            <rect x="9" y="9" width="18" height="18" rx="2.5" fill="#FFFFFF" />
            <text x="18" y="22.5" textAnchor="middle" fontSize="13" fontWeight="800" fill="#18181B">N</text>
          </svg>
        );
      case 'trello':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0079BF" />
            <rect x="9.5" y="9.5" width="6.5" height="16" rx="1.5" fill="#FFFFFF" />
            <rect x="19.5" y="9.5" width="6.5" height="10.5" rx="1.5" fill="#FFFFFF" />
          </svg>
        );
      case 'dropbox':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0061FF" />
            <polygon points="18,10 11,14.5 18,19 25,14.5" fill="#FFFFFF" />
            <polygon points="11,21.5 18,26 25,21.5 18,17" fill="#FFFFFF" fillOpacity="0.85" />
          </svg>
        );
      case 'box':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0061D5" />
            <text x="18" y="22" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#FFFFFF">box</text>
          </svg>
        );
      case 'hubspot':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#FF7A59" />
            <circle cx="18" cy="18" r="5" stroke="#FFFFFF" strokeWidth="2.5" fill="none" />
            <circle cx="24.5" cy="11.5" r="2.2" fill="#FFFFFF" />
            <circle cx="11.5" cy="24.5" r="2.2" fill="#FFFFFF" />
          </svg>
        );
      case 'figma':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1E1E1E" />
            <rect x="12" y="8" width="6" height="6" rx="3" fill="#F24E1E" />
            <rect x="18" y="8" width="6" height="6" rx="3" fill="#FF7262" />
            <rect x="12" y="14" width="6" height="6" rx="3" fill="#A259FF" />
            <circle cx="21" cy="17" r="3" fill="#1ABCFE" />
            <rect x="12" y="20" width="6" height="6" rx="3" fill="#0ACF83" />
          </svg>
        );
      case 'html-to-design':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#111827" />
            <path d="M13 13l-5 5 5 5M23 13l5 5-5 5M19.5 11l-3 14" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        );
      case 'github':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#24292F" />
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M18 8.5a9.5 9.5 0 0 0-3 18.5c.47.09.64-.2.64-.45v-1.6c-2.62.57-3.17-1.12-3.17-1.12-.43-1.08-1.04-1.37-1.04-1.37-.86-.58.06-.57.06-.57.95.07 1.45.97 1.45.97.84 1.45 2.2 1.03 2.74.79.08-.61.33-1.03.6-1.27-2.09-.24-4.29-1.04-4.29-4.65 0-1.03.37-1.87.97-2.53-.1-.24-.42-1.2.09-2.5 0 0 .8-.25 2.61.97a9.1 9.1 0 0 1 4.76 0c1.81-1.22 2.6-.97 2.6-.97.52 1.3.2 2.26.1 2.5.6.66.97 1.5.97 2.53 0 3.62-2.2 4.41-4.3 4.64.34.29.64.87.64 1.75v2.6c0 .25.17.55.65.45A9.5 9.5 0 0 0 18 8.5Z"
              fill="#FFFFFF"
            />
          </svg>
        );
      case 'gitlab':
      case 'gitlab-cicd':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1F1E24" />
            <polygon points="18,27 10,16 26,16" fill="#FC6D26" />
            <polygon points="10,16 12.5,9 15.5,16" fill="#E24329" />
            <polygon points="26,16 23.5,9 20.5,16" fill="#E24329" />
          </svg>
        );
      case 'jira':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0052CC" />
            <path d="M18 9l8 8-8 8-3.5-3.5 4.5-4.5-4.5-4.5L18 9Z" fill="#FFFFFF" />
            <path d="M13.5 13.5 18 18l-4.5 4.5L9 18l4.5-4.5Z" fill="#79B8FF" />
          </svg>
        );
      case 'linear':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#5E6AD2" />
            <circle cx="18" cy="18" r="7.5" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
            <line x1="12.5" y1="23.5" x2="23.5" y2="12.5" stroke="#FFFFFF" strokeWidth="2.2" />
          </svg>
        );
      case 'postgresql':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#336791" />
            <ellipse cx="18" cy="13" rx="7" ry="3.2" fill="#FFFFFF" />
            <path d="M11 13v10c0 1.8 3.1 3.2 7 3.2s7-1.4 7-3.2V13" stroke="#FFFFFF" strokeWidth="1.8" fill="none" />
          </svg>
        );
      case 'mongodb':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#001E2B" />
            <path d="M18 8c3 4 4.5 7.5 4.5 11.2 0 3.2-1.8 5.8-4.5 7.3-2.7-1.5-4.5-4.1-4.5-7.3C13.5 15.5 15 12 18 8Z" fill="#00ED64" />
          </svg>
        );
      case 'mysql':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#00758F" />
            <text x="18" y="21.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#F29111">SQL</text>
          </svg>
        );
      case 'composio':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#18181B" />
            <circle cx="14" cy="18" r="4.5" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
            <circle cx="22" cy="18" r="4.5" stroke="#A855F7" strokeWidth="2.2" fill="none" />
          </svg>
        );
      case 'zapier':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#FF4F00" />
            <path d="M18 9v18M9 18h18M11.6 11.6l12.8 12.8M24.4 11.6 11.6 24.4" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
          </svg>
        );
      case 'n8n':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#EA4B71" />
            <circle cx="11" cy="18" r="2.6" fill="#FFFFFF" />
            <circle cx="18" cy="13" r="2.6" fill="#FFFFFF" />
            <circle cx="25" cy="18" r="2.6" fill="#FFFFFF" />
            <path d="M13 17l3-2.5M20 14.5l3 2.5" stroke="#FFFFFF" strokeWidth="1.8" />
          </svg>
        );
      case 'aws':
      case 'aws-amplify':
      case 'route53':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#232F3E" />
            <text x="18" y="19.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFFFFF">AWS</text>
            <path d="M11 23c4 2.5 10 2.5 14 0" stroke="#FF9900" strokeWidth="2" strokeLinecap="round" fill="none" />
          </svg>
        );
      case 'playwright':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1D2B3A" />
            <circle cx="14" cy="17" r="4" fill="#2EAD33" />
            <circle cx="22" cy="19" r="4" fill="#D65348" />
          </svg>
        );
      case 'vercel':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#09090B" />
            <polygon points="18,9 28,26 8,26" fill="#FFFFFF" />
          </svg>
        );
      case 'netlify':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0E1E25" />
            <polygon points="18,8 28,18 18,28 8,18" fill="#00C7B7" />
          </svg>
        );
      case 'railway':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#13111C" />
            <circle cx="18" cy="18" r="8" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
            <path d="M12 20h12M14 15h8" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
      case 'render':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#000000" />
            <circle cx="15" cy="15" r="4.5" fill="#46E3B7" />
            <rect x="15" y="19.5" width="9" height="6" rx="2" fill="#FFFFFF" />
          </svg>
        );
      case 'fly-io':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#24175B" />
            <path d="M18 8c4 4 6 8 6 12a6 6 0 1 1-12 0c0-4 2-8 6-12Z" fill="#8B5CF6" />
          </svg>
        );
      case 'cloudflare':
      case 'cloudflare-pages':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1E1E1E" />
            <path d="M12 23h13a4 4 0 0 0 .5-7.9A5.5 5.5 0 0 0 15 14a4.5 4.5 0 0 0-3 9Z" fill="#F38020" />
          </svg>
        );
      case 'supabase':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1C1C1C" />
            <path d="M19.5 8 10 20h8l-1.5 8L26 16h-8l1.5-8Z" fill="#3ECF8E" />
          </svg>
        );
      case 'neon':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0D1117" />
            <rect x="10" y="10" width="16" height="16" rx="4" stroke="#00E599" strokeWidth="2.4" fill="none" />
          </svg>
        );
      case 'redis':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#DC382D" />
            <ellipse cx="18" cy="14" rx="8" ry="3" fill="#FFFFFF" />
            <ellipse cx="18" cy="19" rx="8" ry="3" fill="#FFFFFF" fillOpacity="0.85" />
            <ellipse cx="18" cy="24" rx="8" ry="3" fill="#FFFFFF" fillOpacity="0.7" />
          </svg>
        );
      case 'docker':
      case 'docker-hub':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0DB7ED" />
            <rect x="10" y="15" width="4" height="4" fill="#FFFFFF" />
            <rect x="15" y="15" width="4" height="4" fill="#FFFFFF" />
            <rect x="20" y="15" width="4" height="4" fill="#FFFFFF" />
            <rect x="15" y="10" width="4" height="4" fill="#FFFFFF" />
            <path d="M9 21h18c-.5 4-4 6.5-9 6.5S9.5 25 9 21Z" fill="#FFFFFF" />
          </svg>
        );
      case 'kubernetes':
      case 'helm':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#326CE5" />
            <circle cx="18" cy="18" r="7" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
            <circle cx="18" cy="18" r="2.2" fill="#FFFFFF" />
          </svg>
        );
      case 'terraform':
      case 'opentofu':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1D1A2F" />
            <polygon points="10,10 16,13.5 16,20.5 10,17" fill="#7B42BC" />
            <polygon points="17.5,14 23.5,17.5 23.5,24.5 17.5,21" fill="#7B42BC" />
            <polygon points="17.5,8 23.5,11.5 23.5,16 17.5,12.5" fill="#A78BFA" />
          </svg>
        );
      case 'sentry':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#362D59" />
            <path d="M18 9 9.5 24.5h5.5M18 9l8.5 15.5H21" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        );
      case 'datadog':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#632CA6" />
            <text x="18" y="21.5" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">DD</text>
          </svg>
        );
      case 'grafana':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1F242D" />
            <circle cx="18" cy="18" r="7.5" stroke="#F46800" strokeWidth="3" fill="none" />
          </svg>
        );
      case 'gcp':
      case 'firebase':
      case 'firebase-hosting':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1F2937" />
            <polygon points="18,9 26,24 10,24" fill="#FBBC05" />
          </svg>
        );
      case 'azure':
      case 'azure-devops':
      case 'azure-repos':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0078D4" />
            <polygon points="18,9 27,25 19,25 15,17" fill="#FFFFFF" />
            <polygon points="15,17 19,25 9,25" fill="#50E6FF" />
          </svg>
        );
      case 'github-actions':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#2088FF" />
            <circle cx="18" cy="18" r="7" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
            <polygon points="16,14.5 22,18 16,21.5" fill="#FFFFFF" />
          </svg>
        );
      case 'digitalocean':
      case 'digitalocean-app-platform':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0080FF" />
            <circle cx="18" cy="18" r="7" stroke="#FFFFFF" strokeWidth="3.2" strokeDasharray="33 11" fill="none" />
            <rect x="11" y="21" width="3.5" height="3.5" fill="#FFFFFF" />
          </svg>
        );
      case 'heroku':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#430098" />
            <rect x="11" y="9" width="14" height="18" rx="2" stroke="#FFFFFF" strokeWidth="2" fill="none" />
            <path d="M15 22v-5l6-2.5V22" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
          </svg>
        );
      case 'coolify':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#6B21A8" />
            <path d="M18 9v18M10.5 13.5l15 9M25.5 13.5l-15 9" stroke="#E9D5FF" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        );
      case 'dokploy':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0F172A" />
            <polygon points="18,9 26,14 26,22 18,27 10,22 10,14" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
            <circle cx="18" cy="18" r="3" fill="#38BDF8" />
          </svg>
        );
      case 'caprover':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1E3A8A" />
            <circle cx="18" cy="18" r="7.5" stroke="#93C5FD" strokeWidth="2.2" fill="none" />
            <path d="M18 10.5v15M10.5 18h15" stroke="#93C5FD" strokeWidth="1.8" />
          </svg>
        );
      case 'bitbucket':
      case 'bitbucket-pipelines':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0052CC" />
            <polygon points="10,11 26,11 23.5,25 12.5,25" fill="#FFFFFF" />
            <polygon points="15.5,16 20.5,16 19.5,21 16.5,21" fill="#0052CC" />
          </svg>
        );
      case 'jenkins':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#D33833" />
            <circle cx="18" cy="17" r="6.5" fill="#F0D6B7" />
            <polygon points="14,25 22,25 18,21" fill="#18181B" />
          </svg>
        );
      case 'circleci':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#161616" />
            <circle cx="18" cy="18" r="7.5" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="36 10" fill="none" />
            <circle cx="18" cy="18" r="2.6" fill="#FFFFFF" />
          </svg>
        );
      case 'travis-ci':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#C71D2E" />
            <path d="M11 13h14M18 13v12" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          </svg>
        );
      case 'argocd':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#EF7B4D" />
            <circle cx="18" cy="18" r="7.5" fill="#FFFFFF" />
            <circle cx="15.5" cy="16.5" r="1.5" fill="#1E293B" />
            <circle cx="20.5" cy="16.5" r="1.5" fill="#1E293B" />
          </svg>
        );
      case 'fluxcd':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1D4ED8" />
            <path d="M12 22c3-6 9-6 12 0M14 14l4-4 4 4" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        );
      case 'pulumi':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#8A3391" />
            <polygon points="18,9 26,18 18,27 10,18" stroke="#FFFFFF" strokeWidth="2.4" fill="none" />
          </svg>
        );
      case 'ansible':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#111111" />
            <circle cx="18" cy="18" r="9" fill="#EE0000" />
            <path d="M18 11.5 13 24h2.5l1.2-3.2h2.8l2 3.2H24L18 11.5Z" fill="#FFFFFF" />
          </svg>
        );
      case 'planetscale':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#09090B" />
            <circle cx="18" cy="18" r="8" stroke="#FFFFFF" strokeWidth="2.4" fill="none" />
            <line x1="12" y1="24" x2="24" y2="12" stroke="#FFFFFF" strokeWidth="2.4" />
          </svg>
        );
      case 'turso':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#112A2A" />
            <path d="M18 9 26 15v9l-8 4-8-4v-9l8-6Z" fill="#4FF8D2" />
          </svg>
        );
      case 'godaddy':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1BDBDB" />
            <path d="M11 19c0-4 3-7 7-7s7 3 7 7c0 3-2 5-5 5h-4" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          </svg>
        );
      case 'namecheap':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#DE3723" />
            <path d="M12 23V13l12 10V13" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        );
      case 'prometheus':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#E6522C" />
            <circle cx="18" cy="17" r="6" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
            <rect x="13" y="24.5" width="10" height="2" rx="1" fill="#FFFFFF" />
          </svg>
        );
      case 'new-relic':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#008C99" />
            <polygon points="18,9 26,13.5 26,22.5 18,27 10,22.5 10,13.5" fill="#1CE783" />
          </svg>
        );
      case 'uptimerobot':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#14212B" />
            <circle cx="18" cy="18" r="7" fill="#3BD671" />
          </svg>
        );
      case 'better-stack':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0B0F19" />
            <rect x="10" y="11" width="16" height="4" rx="2" fill="#818CF8" />
            <rect x="10" y="17" width="16" height="4" rx="2" fill="#6366F1" />
            <rect x="10" y="23" width="10" height="4" rx="2" fill="#4F46E5" />
          </svg>
        );
      case 'opentelemetry':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#1E293B" />
            <circle cx="18" cy="18" r="7" stroke="#F5A800" strokeWidth="2.5" fill="none" />
            <circle cx="18" cy="18" r="2.8" fill="#425CC7" />
          </svg>
        );
      case 'oci':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#C74634" />
            <rect x="9" y="13.5" width="18" height="9" rx="4.5" stroke="#FFFFFF" strokeWidth="2.4" fill="none" />
          </svg>
        );
      case 'ibm-cloud':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0F62FE" />
            <text x="18" y="21.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFFFFF">IBM</text>
          </svg>
        );
      case 'custom-mcp':
      case 'mcp':
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0F172A" />
            <path
              d="M11 23V14.5a3.5 3.5 0 0 1 7 0V23M18 14.5a3.5 3.5 0 0 1 7 0V20"
              stroke="#F8FAFC"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <circle cx="25" cy="23.5" r="2" fill="#38BDF8" />
          </svg>
        );
      default: {
        const initials = name
          .split(/[\s._-]+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() ?? '')
          .join('');
        return (
          <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#4F46E5" />
            <text x="18" y="21.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">
              {initials || 'MC'}
            </text>
          </svg>
        );
      }
    }
  };

  return (
    <div
      className={cn(
        'h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-border/60 shadow-sm',
        className
      )}
    >
      {renderMark()}
    </div>
  );
}
