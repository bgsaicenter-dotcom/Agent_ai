import { create } from 'zustand';
import { ENV } from '../../../utils/env';
import { generateId } from '../../../utils/format';
import type {
  ConnectedAccountRecord,
  ConnectorAccountState,
  ConnectorActivityEntry,
  ConnectorApprovalRequest,
  ConnectorCatalogueItem,
  CustomAuthMethod,
  DeploymentEnvironment,
  HumanPermissionCategory,
  McpTransportType,
} from '../types/connector';
import { canTransitionAccountState } from '../utils/stateLabels';

export const CONNECTOR_CATALOGUE: ConnectorCatalogueItem[] = [
  // Communication
  {
    id: 'cat_gmail',
    slug: 'gmail',
    name: 'Gmail',
    description: 'Read emails, search threads, and draft or send replies with your approval.',
    category: 'Communication',
    iconName: 'Mail',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content', 'send_comms'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_outlook',
    slug: 'microsoft-outlook',
    name: 'Microsoft Outlook',
    description: 'Access your Outlook inbox, search messages, and draft emails.',
    category: 'Communication',
    iconName: 'Mail',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content', 'send_comms'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_slack',
    slug: 'slack',
    name: 'Slack',
    description: 'Summarize channels, search messages, and post updates when approved.',
    category: 'Communication',
    iconName: 'MessageSquare',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'send_comms'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_teams',
    slug: 'microsoft-teams',
    name: 'Microsoft Teams',
    description: 'Read team channels, summarize discussions, and send messages.',
    category: 'Communication',
    iconName: 'MessageSquare',
    providerAdapter: 'composio',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info', 'send_comms'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },

  // Productivity
  {
    id: 'cat_gdrive',
    slug: 'google-drive',
    name: 'Google Drive',
    description: 'Find documents, browse folders, and read authorized files.',
    category: 'Productivity',
    iconName: 'HardDrive',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_gcal',
    slug: 'google-calendar',
    name: 'Google Calendar',
    description: 'Check your schedule, find free slots, and create events.',
    category: 'Productivity',
    iconName: 'Calendar',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_gsheets',
    slug: 'google-sheets',
    name: 'Google Sheets',
    description: 'Read spreadsheet data and append or update rows with approval.',
    category: 'Productivity',
    iconName: 'Table',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'create_content', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_gdocs',
    slug: 'google-docs',
    name: 'Google Docs',
    description: 'Read documents, summarize notes, and draft new docs.',
    category: 'Productivity',
    iconName: 'FileText',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'create_content', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_notion',
    slug: 'notion',
    name: 'Notion',
    description: 'Search workspace pages, read databases, and create notes.',
    category: 'Productivity',
    iconName: 'BookOpen',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },
  {
    id: 'cat_trello',
    slug: 'trello',
    name: 'Trello',
    description: 'View boards, check card statuses, and create tasks.',
    category: 'Productivity',
    iconName: 'Kanban',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'create_content', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_dropbox',
    slug: 'dropbox',
    name: 'Dropbox',
    description: 'Search folders and read authorized shared files.',
    category: 'Productivity',
    iconName: 'HardDrive',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_box',
    slug: 'box',
    name: 'Box',
    description: 'Access enterprise Box folders and retrieve document content.',
    category: 'Productivity',
    iconName: 'HardDrive',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_hubspot',
    slug: 'hubspot',
    name: 'HubSpot',
    description: 'Read CRM contacts, deals, and tickets with your approval.',
    category: 'Productivity',
    iconName: 'Layers',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_figma',
    slug: 'figma',
    name: 'Figma',
    description: 'Inspect design files, frames, and comments.',
    category: 'Productivity',
    iconName: 'Sparkles',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },
  {
    id: 'cat_html_to_design',
    slug: 'html-to-design',
    name: 'html.to.design',
    description:
      'Import live web URLs and HTML into Figma via remote MCP (requires Figma plugin MCP tab open).',
    category: 'Productivity',
    iconName: 'Globe',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'create_content', 'execute_external'],
    supportsMultipleAccounts: false,
    documentationUrl: 'https://html.to.design/docs/mcp-tab/',
  },

  // Development
  {
    id: 'cat_github',
    slug: 'github',
    name: 'GitHub',
    description: 'Check repositories, read issues, review pull requests, and search code.',
    category: 'Development',
    iconName: 'GitBranch',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },
  {
    id: 'cat_gitlab',
    slug: 'gitlab',
    name: 'GitLab',
    description: 'Inspect projects, merge requests, issues, and CI pipelines.',
    category: 'Development',
    iconName: 'GitBranch',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_jira',
    slug: 'jira',
    name: 'Jira',
    description: 'Search tickets, check sprint progress, and update issue statuses.',
    category: 'Development',
    iconName: 'CheckSquare',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_linear',
    slug: 'linear',
    name: 'Linear',
    description: 'Track engineering issues, cycles, and create tasks.',
    category: 'Development',
    iconName: 'Layers',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },

  // Database
  {
    id: 'cat_postgres',
    slug: 'postgresql',
    name: 'PostgreSQL',
    description: 'Run safe read-only queries and inspect database schemas.',
    category: 'Database',
    iconName: 'Database',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },
  {
    id: 'cat_mongodb',
    slug: 'mongodb',
    name: 'MongoDB',
    description: 'Browse collections and run read-only document queries.',
    category: 'Database',
    iconName: 'Database',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },
  {
    id: 'cat_mysql',
    slug: 'mysql',
    name: 'MySQL',
    description: 'Inspect tables and run parameterized read-only SQL queries.',
    category: 'Database',
    iconName: 'Database',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },

  // Automation
  {
    id: 'cat_composio',
    slug: 'composio',
    name: 'Composio',
    description: 'Managed authentication hub for 100+ SaaS toolkits.',
    category: 'Automation',
    iconName: 'Sparkles',
    providerAdapter: 'composio',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: false,
    documentationUrl: 'https://docs.composio.dev/',
  },
  {
    id: 'cat_zapier',
    slug: 'zapier',
    name: 'Zapier MCP',
    description: 'Connect your Zapier MCP server to run your authorized app actions.',
    category: 'Automation',
    iconName: 'Zap',
    providerAdapter: 'zapier',
    availability: 'available',
    supportedPermissions: ['read_info', 'create_content', 'execute_external'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://mcp.zapier.com/',
  },
  {
    id: 'cat_n8n',
    slug: 'n8n',
    name: 'n8n',
    description: 'Trigger allowlisted n8n workflows from voice or text.',
    category: 'Automation',
    iconName: 'Workflow',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.n8n.io/',
  },

  // Cloud & Browser
  {
    id: 'cat_aws',
    slug: 'aws',
    name: 'AWS',
    description: 'Inspect EC2, S3, RDS, Lambda, ECS/EKS, CloudWatch, Route 53, and Cost Explorer.',
    category: 'Cloud Infrastructure',
    iconName: 'Cloud',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },
  {
    id: 'cat_gcp',
    slug: 'gcp',
    name: 'Google Cloud (GCP)',
    description: 'Inspect Compute, Cloud Run, GKE, Storage, and Cloud Logging.',
    category: 'Cloud Infrastructure',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://cloud.google.com/',
  },
  {
    id: 'cat_azure',
    slug: 'azure',
    name: 'Microsoft Azure',
    description: 'Inspect Azure App Services, AKS, Storage, and Monitor metrics.',
    category: 'Cloud Infrastructure',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://azure.microsoft.com/',
  },
  {
    id: 'cat_digitalocean',
    slug: 'digitalocean',
    name: 'DigitalOcean',
    description: 'Inspect Droplets, App Platform apps, and managed databases.',
    category: 'Cloud Infrastructure',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.digitalocean.com/',
  },
  {
    id: 'cat_oci',
    slug: 'oci',
    name: 'Oracle Cloud (OCI)',
    description: 'Inspect OCI compute instances, buckets, and cloud health.',
    category: 'Cloud Infrastructure',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.oracle.com/iaas/',
  },
  {
    id: 'cat_ibm_cloud',
    slug: 'ibm-cloud',
    name: 'IBM Cloud',
    description: 'Inspect IBM Cloud clusters, services, and resource health.',
    category: 'Cloud Infrastructure',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://cloud.ibm.com/docs',
  },
  {
    id: 'cat_playwright',
    slug: 'playwright',
    name: 'Playwright Browser',
    description: 'Sandboxed headless web browsing and page content extraction.',
    category: 'Cloud & Browser',
    iconName: 'Globe',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: false,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },

  // Deployment Platforms
  {
    id: 'cat_vercel',
    slug: 'vercel',
    name: 'Vercel',
    description: 'Inspect projects, preview/production deployments, build logs, domains, and approved rollbacks.',
    category: 'Deployment',
    iconName: 'Triangle',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    remoteMcpEndpoint: 'https://mcp.vercel.com',
    documentationUrl: 'https://vercel.com/docs/mcp/vercel-mcp',
  },
  {
    id: 'cat_netlify',
    slug: 'netlify',
    name: 'Netlify',
    description: 'Inspect sites, deploy previews, build logs, and trigger approved deploys.',
    category: 'Deployment',
    iconName: 'Globe',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.netlify.com/',
  },
  {
    id: 'cat_railway',
    slug: 'railway',
    name: 'Railway',
    description: 'Monitor Railway services, deployment statuses, and runtime logs.',
    category: 'Deployment',
    iconName: 'Server',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.railway.com/',
  },
  {
    id: 'cat_render',
    slug: 'render',
    name: 'Render',
    description: 'Inspect Render web services, deploy history, and build diagnostics.',
    category: 'Deployment',
    iconName: 'Server',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://render.com/docs',
  },
  {
    id: 'cat_flyio',
    slug: 'fly-io',
    name: 'Fly.io',
    description: 'Check Fly Machines, app regions, deployment status, and logs.',
    category: 'Deployment',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://fly.io/docs/',
  },
  {
    id: 'cat_do_app_platform',
    slug: 'digitalocean-app-platform',
    name: 'DO App Platform',
    description: 'Monitor DigitalOcean App Platform deployments and build logs.',
    category: 'Deployment',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.digitalocean.com/products/app-platform/',
  },
  {
    id: 'cat_firebase_hosting',
    slug: 'firebase-hosting',
    name: 'Firebase Hosting',
    description: 'Inspect Firebase Hosting sites, releases, and preview channels.',
    category: 'Deployment',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://firebase.google.com/docs/hosting',
  },
  {
    id: 'cat_cloudflare_pages',
    slug: 'cloudflare-pages',
    name: 'Cloudflare Pages',
    description: 'View Cloudflare Pages builds, preview URLs, and deployment history.',
    category: 'Deployment',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://developers.cloudflare.com/pages/',
  },
  {
    id: 'cat_aws_amplify',
    slug: 'aws-amplify',
    name: 'AWS Amplify',
    description: 'Inspect Amplify branches, build statuses, and hosting URLs.',
    category: 'Deployment',
    iconName: 'Cloud',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.amplify.aws/',
  },
  {
    id: 'cat_heroku',
    slug: 'heroku',
    name: 'Heroku',
    description: 'Check Heroku dynos, releases, build logs, and app health.',
    category: 'Deployment',
    iconName: 'Server',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://devcenter.heroku.com/',
  },
  {
    id: 'cat_coolify',
    slug: 'coolify',
    name: 'Coolify',
    description: 'Self-hosted deployment status, logs, and approved redeploys.',
    category: 'Deployment',
    iconName: 'Server',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://coolify.io/docs',
  },
  {
    id: 'cat_dokploy',
    slug: 'dokploy',
    name: 'Dokploy',
    description: 'Inspect self-hosted Dokploy applications, builds, and logs.',
    category: 'Deployment',
    iconName: 'Server',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.dokploy.com/',
  },
  {
    id: 'cat_caprover',
    slug: 'caprover',
    name: 'CapRover',
    description: 'Monitor CapRover apps, build logs, and container health.',
    category: 'Deployment',
    iconName: 'Server',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://caprover.com/docs/',
  },

  // CI/CD
  {
    id: 'cat_github_actions',
    slug: 'github-actions',
    name: 'GitHub Actions',
    description: 'Monitor workflows, build jobs, test logs, and trigger approved runs.',
    category: 'CI/CD',
    iconName: 'Workflow',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.github.com/actions',
  },
  {
    id: 'cat_gitlab_cicd',
    slug: 'gitlab-cicd',
    name: 'GitLab CI/CD',
    description: 'Inspect pipeline stages, failed jobs, and manual deployment gates.',
    category: 'CI/CD',
    iconName: 'Workflow',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.gitlab.com/ee/ci/',
  },
  {
    id: 'cat_jenkins',
    slug: 'jenkins',
    name: 'Jenkins',
    description: 'Check Jenkins job status, console output, and pipeline stages.',
    category: 'CI/CD',
    iconName: 'Workflow',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://www.jenkins.io/doc/',
  },
  {
    id: 'cat_circleci',
    slug: 'circleci',
    name: 'CircleCI',
    description: 'Inspect CircleCI pipelines, workflows, and test results.',
    category: 'CI/CD',
    iconName: 'Workflow',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://circleci.com/docs/',
  },
  {
    id: 'cat_azure_devops',
    slug: 'azure-devops',
    name: 'Azure DevOps',
    description: 'Monitor Azure Pipelines, release approvals, and build diagnostics.',
    category: 'CI/CD',
    iconName: 'Workflow',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://learn.microsoft.com/azure/devops/',
  },
  {
    id: 'cat_bitbucket_pipelines',
    slug: 'bitbucket-pipelines',
    name: 'Bitbucket Pipelines',
    description: 'Check Bitbucket pipeline runs, logs, and deployment stages.',
    category: 'CI/CD',
    iconName: 'Workflow',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://support.atlassian.com/bitbucket-cloud/',
  },
  {
    id: 'cat_travis_ci',
    slug: 'travis-ci',
    name: 'Travis CI',
    description: 'Inspect Travis CI build history and job logs.',
    category: 'CI/CD',
    iconName: 'Workflow',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.travis-ci.com/',
  },
  {
    id: 'cat_argocd',
    slug: 'argocd',
    name: 'Argo CD',
    description: 'Inspect GitOps application sync status and cluster health.',
    category: 'CI/CD',
    iconName: 'GitBranch',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://argo-cd.readthedocs.io/',
  },
  {
    id: 'cat_fluxcd',
    slug: 'fluxcd',
    name: 'Flux CD',
    description: 'Check Flux reconciliation status and GitOps kustomizations.',
    category: 'CI/CD',
    iconName: 'GitBranch',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://fluxcd.io/docs/',
  },

  // Source Code Management (GitHub & GitLab already exist above)
  {
    id: 'cat_bitbucket',
    slug: 'bitbucket',
    name: 'Bitbucket',
    description: 'Browse repositories, branches, commits, and pull requests.',
    category: 'Source Code Management',
    iconName: 'GitBranch',
    providerAdapter: 'composio',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'create_content'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://support.atlassian.com/bitbucket-cloud/',
  },
  {
    id: 'cat_azure_repos',
    slug: 'azure-repos',
    name: 'Azure Repos',
    description: 'Inspect Git repositories, branches, and pull requests.',
    category: 'Source Code Management',
    iconName: 'GitBranch',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://learn.microsoft.com/azure/devops/repos/',
  },

  // Container Management
  {
    id: 'cat_docker',
    slug: 'docker',
    name: 'Docker',
    description: 'Inspect container statuses, logs, and image metadata via sandboxed host.',
    category: 'Container Management',
    iconName: 'Server',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: false,
    documentationUrl: 'https://docs.docker.com/',
  },
  {
    id: 'cat_docker_hub',
    slug: 'docker-hub',
    name: 'Docker Hub',
    description: 'Browse container repositories, image tags, and vulnerability summaries.',
    category: 'Container Management',
    iconName: 'Server',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.docker.com/docker-hub/',
  },
  {
    id: 'cat_kubernetes',
    slug: 'kubernetes',
    name: 'Kubernetes',
    description: 'Inspect cluster health, pods, services, and deployment rollouts.',
    category: 'Container Management',
    iconName: 'Layers',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://kubernetes.io/docs/',
  },
  {
    id: 'cat_helm',
    slug: 'helm',
    name: 'Helm',
    description: 'Inspect Helm releases, chart values, and revision history.',
    category: 'Container Management',
    iconName: 'Layers',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://helm.sh/docs/',
  },

  // Infrastructure as Code
  {
    id: 'cat_terraform',
    slug: 'terraform',
    name: 'Terraform',
    description: 'Inspect infrastructure state, workspaces, and review change plans.',
    category: 'Infrastructure as Code',
    iconName: 'Layers',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://developer.hashicorp.com/terraform',
  },
  {
    id: 'cat_opentofu',
    slug: 'opentofu',
    name: 'OpenTofu',
    description: 'Inspect OpenTofu state and review infrastructure change plans.',
    category: 'Infrastructure as Code',
    iconName: 'Layers',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://opentofu.org/docs/',
  },
  {
    id: 'cat_pulumi',
    slug: 'pulumi',
    name: 'Pulumi',
    description: 'Inspect Pulumi stacks, resource outputs, and preview updates.',
    category: 'Infrastructure as Code',
    iconName: 'Layers',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://www.pulumi.com/docs/',
  },
  {
    id: 'cat_ansible',
    slug: 'ansible',
    name: 'Ansible',
    description: 'Inspect playbooks, inventory hosts, and approved automation runs.',
    category: 'Infrastructure as Code',
    iconName: 'Layers',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'execute_external'],
    supportsMultipleAccounts: false,
    documentationUrl: 'https://docs.ansible.com/',
  },

  // Additional Databases (PostgreSQL, MongoDB, MySQL already exist above)
  {
    id: 'cat_supabase',
    slug: 'supabase',
    name: 'Supabase',
    description: 'Inspect Postgres schemas, Edge Functions, auth status, and logs.',
    category: 'Database',
    iconName: 'Database',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'modify_info'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://supabase.com/docs',
  },
  {
    id: 'cat_neon',
    slug: 'neon',
    name: 'Neon',
    description: 'Manage serverless Postgres branches, schemas, and read-only queries.',
    category: 'Database',
    iconName: 'Database',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://neon.tech/docs',
  },
  {
    id: 'cat_redis',
    slug: 'redis',
    name: 'Redis',
    description: 'Inspect cache health, memory usage, and keyspace metrics.',
    category: 'Database',
    iconName: 'Database',
    providerAdapter: 'backend_local',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://redis.io/docs/',
  },
  {
    id: 'cat_firebase_db',
    slug: 'firebase',
    name: 'Firebase',
    description: 'Inspect Firestore collections, database rules, and project status.',
    category: 'Database',
    iconName: 'Database',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://firebase.google.com/docs',
  },
  {
    id: 'cat_planetscale',
    slug: 'planetscale',
    name: 'PlanetScale',
    description: 'Inspect MySQL branches, deploy requests, and query insights.',
    category: 'Database',
    iconName: 'Database',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://planetscale.com/docs',
  },
  {
    id: 'cat_turso',
    slug: 'turso',
    name: 'Turso',
    description: 'Inspect libSQL edge databases, replicas, and read-only queries.',
    category: 'Database',
    iconName: 'Database',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.turso.tech/',
  },

  // Domain & Networking
  {
    id: 'cat_cloudflare',
    slug: 'cloudflare',
    name: 'Cloudflare',
    description: 'Inspect DNS records, SSL/TLS status, CDN cache, and Workers.',
    category: 'Domain & Networking',
    iconName: 'Globe',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info', 'modify_info'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://developers.cloudflare.com/',
  },
  {
    id: 'cat_route53',
    slug: 'route53',
    name: 'AWS Route 53',
    description: 'Inspect hosted zones, DNS records, and health checks.',
    category: 'Domain & Networking',
    iconName: 'Globe',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.aws.amazon.com/route53/',
  },
  {
    id: 'cat_godaddy',
    slug: 'godaddy',
    name: 'GoDaddy',
    description: 'Check domain registration status, expiration, and DNS records.',
    category: 'Domain & Networking',
    iconName: 'Globe',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://developer.godaddy.com/',
  },
  {
    id: 'cat_namecheap',
    slug: 'namecheap',
    name: 'Namecheap',
    description: 'Inspect domains, SSL certificates, and DNS host records.',
    category: 'Domain & Networking',
    iconName: 'Globe',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'modify_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://www.namecheap.com/support/api/',
  },

  // Monitoring & Observability
  {
    id: 'cat_sentry',
    slug: 'sentry',
    name: 'Sentry',
    description: 'Inspect application exceptions, stack traces, and release regressions.',
    category: 'Monitoring & Observability',
    iconName: 'Activity',
    providerAdapter: 'native_mcp',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    supportsProjectSelection: true,
    documentationUrl: 'https://docs.sentry.io/',
  },
  {
    id: 'cat_datadog',
    slug: 'datadog',
    name: 'Datadog',
    description: 'Query APM metrics, runtime logs, and active monitor alerts.',
    category: 'Monitoring & Observability',
    iconName: 'Activity',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.datadoghq.com/',
  },
  {
    id: 'cat_grafana',
    slug: 'grafana',
    name: 'Grafana',
    description: 'Inspect dashboards, alert rules, and Loki/Tempo traces.',
    category: 'Monitoring & Observability',
    iconName: 'Activity',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://grafana.com/docs/',
  },
  {
    id: 'cat_prometheus',
    slug: 'prometheus',
    name: 'Prometheus',
    description: 'Query time-series metrics and active firing alerts.',
    category: 'Monitoring & Observability',
    iconName: 'Activity',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info'],
    supportsMultipleAccounts: false,
    documentationUrl: 'https://prometheus.io/docs/',
  },
  {
    id: 'cat_newrelic',
    slug: 'new-relic',
    name: 'New Relic',
    description: 'Inspect application performance, errors, and incident status.',
    category: 'Monitoring & Observability',
    iconName: 'Activity',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://docs.newrelic.com/',
  },
  {
    id: 'cat_uptimerobot',
    slug: 'uptimerobot',
    name: 'UptimeRobot',
    description: 'Check endpoint uptime monitors and incident history.',
    category: 'Monitoring & Observability',
    iconName: 'Activity',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://uptimerobot.com/api/',
  },
  {
    id: 'cat_betterstack',
    slug: 'better-stack',
    name: 'Better Stack',
    description: 'Inspect uptime incidents, status pages, and log streams.',
    category: 'Monitoring & Observability',
    iconName: 'Activity',
    providerAdapter: 'custom_api',
    availability: 'available',
    supportedPermissions: ['read_info', 'search_info'],
    supportsMultipleAccounts: true,
    documentationUrl: 'https://betterstack.com/docs/',
  },
  {
    id: 'cat_otel',
    slug: 'opentelemetry',
    name: 'OpenTelemetry',
    description: 'Query OpenTelemetry traces, spans, and service health metrics.',
    category: 'Monitoring & Observability',
    iconName: 'Activity',
    providerAdapter: 'custom_api',
    availability: 'admin_setup_required',
    supportedPermissions: ['read_info'],
    supportsMultipleAccounts: false,
    documentationUrl: 'https://opentelemetry.io/docs/',
  },

  // Custom
  {
    id: 'cat_custom_mcp',
    slug: 'custom-mcp',
    name: 'Custom MCP Server',
    description: 'Connect any compatible remote MCP server or backend preset.',
    category: 'Custom',
    iconName: 'Server',
    providerAdapter: 'native_mcp',
    availability: 'template',
    supportedPermissions: ['read_info', 'search_info', 'create_content', 'execute_external'],
    supportsMultipleAccounts: true,
    isCustomTemplate: true,
    documentationUrl: 'https://modelcontextprotocol.io/',
  },
];

interface ConnectorStore {
  catalogue: ConnectorCatalogueItem[];
  accounts: ConnectedAccountRecord[];
  approvals: ConnectorApprovalRequest[];
  activities: ConnectorActivityEntry[];
  pendingResumeObjective: string | null;

  setPendingResumeObjective: (objective: string | null) => void;
  initiateStandardConnection: (
    item: ConnectorCatalogueItem,
    grantedCategories: HumanPermissionCategory[],
    accountLabel?: string,
    accountType?: 'personal' | 'work'
  ) => ConnectedAccountRecord;
  addCustomMcpConnector: (payload: {
    name: string;
    serverUrl?: string;
    transportType: McpTransportType;
    authMethod: CustomAuthMethod;
    credentialRef?: string;
    stdioPresetId?: string;
    protocolVersion?: string;
    timeoutSeconds?: number;
  }) => ConnectedAccountRecord;
  transitionAccountState: (
    id: string,
    nextState: ConnectorAccountState,
    userMessage?: string,
    technicalMessage?: string
  ) => boolean;
  setDefaultAccount: (id: string) => void;
  setDefaultProjectAndEnvironment: (
    id: string,
    projectId: string,
    environment: DeploymentEnvironment
  ) => void;
  toggleAccountEnabled: (id: string) => void;
  toggleConversationAccess: (id: string) => void;
  updateAccountPermissions: (id: string, categories: HumanPermissionCategory[]) => void;
  disconnectAccount: (id: string) => void;
  revokeAccount: (id: string) => void;
  removeAccount: (id: string) => void;
  resolveApproval: (id: string, decision: 'approved' | 'rejected') => void;
  logActivity: (entry: Omit<ConnectorActivityEntry, 'id' | 'timestamp'>) => void;
  clearActivities: () => void;
}

export const useConnectorStore = create<ConnectorStore>((set, get) => ({
  catalogue: CONNECTOR_CATALOGUE,
  accounts: [],
  approvals: [],
  activities: [],
  pendingResumeObjective: null,

  setPendingResumeObjective: (pendingResumeObjective) => set({ pendingResumeObjective }),

  initiateStandardConnection: (item, grantedCategories, accountLabel, accountType = 'personal') => {
    const now = new Date().toISOString();
    const existingForSlug = get().accounts.filter((a) => a.connectorSlug === item.slug);
    const initialState: ConnectorAccountState = ENV.BACKEND_ENABLED
      ? 'awaiting_authorization'
      : 'backend_unavailable';

    const record: ConnectedAccountRecord = {
      id: generateId('acc'),
      connectorSlug: item.slug,
      connectorName: item.name,
      category: item.category,
      iconName: item.iconName,
      providerAdapter: item.providerAdapter,
      accountDisplayName:
        accountLabel?.trim() ||
        `${item.name} (${accountType === 'work' ? 'Work' : 'Personal'})`,
      accountType,
      isDefault: existingForSlug.length === 0,
      state: initialState,
      enabled: true,
      grantedCategories,
      scopes: [],
      isCustomMcp: false,
      serverUrl: item.remoteMcpEndpoint,
      supportsProjectSelection: item.supportsProjectSelection,
      discoveredTools: [],
      lastErrorUserMessage: ENV.BACKEND_ENABLED
        ? undefined
        : 'Your assistant backend is not connected yet. Connect the backend to sign in with your official account.',
      lastErrorTechnical: ENV.BACKEND_ENABLED
        ? undefined
        : `VITE_ENABLE_BACKEND_INTEGRATION=false (adapter=${item.providerAdapter})`,
      conversationEnabled: true,
      createdAt: now,
      updatedAt: now,
    };

    set((s) => ({ accounts: [record, ...s.accounts] }));
    get().logActivity({
      applicationName: item.name,
      accountDisplayName: record.accountDisplayName,
      actionDescription: ENV.BACKEND_ENABLED
        ? 'Initiated account authorization'
        : 'Connection requested (Backend offline)',
      status: ENV.BACKEND_ENABLED ? 'info' : 'failed',
      resultSummary: ENV.BACKEND_ENABLED
        ? 'Waiting for official provider sign-in'
        : 'Backend service required to complete provider sign-in',
      failureReason: ENV.BACKEND_ENABLED ? undefined : 'Backend not connected',
    });

    return record;
  },

  addCustomMcpConnector: (payload) => {
    const now = new Date().toISOString();
    const state: ConnectorAccountState = ENV.BACKEND_ENABLED
      ? 'connecting'
      : 'backend_unavailable';

    const record: ConnectedAccountRecord = {
      id: generateId('mcp'),
      connectorSlug: payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      connectorName: payload.name.trim(),
      category: 'Custom',
      iconName: 'Server',
      providerAdapter:
        payload.transportType === 'stdio-backend-managed' ? 'backend_local' : 'native_mcp',
      accountDisplayName: payload.name.trim(),
      accountType: 'custom_server',
      isDefault: true,
      state,
      enabled: true,
      grantedCategories: ['read_info', 'search_info'],
      scopes: [],
      isCustomMcp: true,
      serverUrl: payload.serverUrl?.trim(),
      transportType: payload.transportType,
      authMethod: payload.authMethod,
      credentialRef: payload.credentialRef?.trim(),
      stdioPresetId: payload.stdioPresetId,
      protocolVersion: payload.protocolVersion ?? 'auto',
      timeoutSeconds: payload.timeoutSeconds ?? 30,
      discoveredTools: [],
      lastErrorUserMessage: ENV.BACKEND_ENABLED
        ? undefined
        : 'Configuration saved. Connect the backend MCP Host to verify and discover tools.',
      conversationEnabled: true,
      createdAt: now,
      updatedAt: now,
    };

    set((s) => ({ accounts: [record, ...s.accounts] }));
    get().logActivity({
      applicationName: record.connectorName,
      actionDescription: 'Saved custom MCP server configuration',
      status: ENV.BACKEND_ENABLED ? 'info' : 'failed',
      resultSummary: ENV.BACKEND_ENABLED
        ? 'Verifying server connection'
        : 'Saved locally; backend required to connect and discover tools',
    });

    return record;
  },

  transitionAccountState: (id, nextState, userMessage, technicalMessage) => {
    const target = get().accounts.find((a) => a.id === id);
    if (!target || !canTransitionAccountState(target.state, nextState)) return false;

    set((s) => ({
      accounts: s.accounts.map((a) =>
        a.id === id
          ? {
              ...a,
              state: nextState,
              lastErrorUserMessage: userMessage,
              lastErrorTechnical: technicalMessage,
              updatedAt: new Date().toISOString(),
            }
          : a
      ),
    }));
    return true;
  },

  setDefaultAccount: (id) => {
    const target = get().accounts.find((a) => a.id === id);
    if (!target) return;
    set((s) => ({
      accounts: s.accounts.map((a) =>
        a.connectorSlug === target.connectorSlug
          ? { ...a, isDefault: a.id === id, updatedAt: new Date().toISOString() }
          : a
      ),
    }));
  },

  setDefaultProjectAndEnvironment: (id, defaultProjectId, defaultEnvironment) => {
    set((s) => ({
      accounts: s.accounts.map((a) =>
        a.id === id
          ? {
              ...a,
              defaultProjectId,
              defaultEnvironment,
              updatedAt: new Date().toISOString(),
            }
          : a
      ),
    }));
  },

  toggleAccountEnabled: (id) => {
    set((s) => ({
      accounts: s.accounts.map((a) =>
        a.id === id
          ? {
              ...a,
              enabled: !a.enabled,
              state: !a.enabled
                ? ENV.BACKEND_ENABLED
                  ? 'disconnected'
                  : 'backend_unavailable'
                : 'disabled',
              updatedAt: new Date().toISOString(),
            }
          : a
      ),
    }));
  },

  toggleConversationAccess: (id) => {
    set((s) => ({
      accounts: s.accounts.map((a) =>
        a.id === id ? { ...a, conversationEnabled: !a.conversationEnabled } : a
      ),
    }));
  },

  updateAccountPermissions: (id, grantedCategories) => {
    set((s) => ({
      accounts: s.accounts.map((a) =>
        a.id === id ? { ...a, grantedCategories, updatedAt: new Date().toISOString() } : a
      ),
    }));
  },

  disconnectAccount: (id) => {
    const target = get().accounts.find((a) => a.id === id);
    set((s) => ({
      accounts: s.accounts.map((a) =>
        a.id === id
          ? { ...a, state: 'disconnected', updatedAt: new Date().toISOString() }
          : a
      ),
    }));
    if (target) {
      get().logActivity({
        applicationName: target.connectorName,
        accountDisplayName: target.accountDisplayName,
        actionDescription: 'Disconnected account',
        status: 'info',
        resultSummary: 'Tools are no longer accessible to the assistant',
      });
    }
  },

  revokeAccount: (id) => {
    const target = get().accounts.find((a) => a.id === id);
    set((s) => ({
      accounts: s.accounts.map((a) =>
        a.id === id
          ? {
              ...a,
              state: 'revoked',
              scopes: [],
              discoveredTools: [],
              updatedAt: new Date().toISOString(),
            }
          : a
      ),
    }));
    if (target) {
      get().logActivity({
        applicationName: target.connectorName,
        accountDisplayName: target.accountDisplayName,
        actionDescription: 'Revoked authorization',
        status: 'info',
        resultSummary: 'Access revoked; sign in again to reconnect',
      });
    }
  },

  removeAccount: (id) => {
    const target = get().accounts.find((a) => a.id === id);
    set((s) => ({ accounts: s.accounts.filter((a) => a.id !== id) }));
    if (target) {
      get().logActivity({
        applicationName: target.connectorName,
        accountDisplayName: target.accountDisplayName,
        actionDescription: 'Removed connector configuration',
        status: 'info',
        resultSummary: 'Removed from connected list',
      });
    }
  },

  resolveApproval: (id, decision) => {
    set((s) => ({
      approvals: s.approvals.map((a) => (a.id === id ? { ...a, status: decision } : a)),
    }));
  },

  logActivity: (entry) => {
    const full: ConnectorActivityEntry = {
      ...entry,
      id: generateId('cact'),
      timestamp: new Date().toISOString(),
    };
    set((s) => ({ activities: [full, ...s.activities].slice(0, 500) }));
  },

  clearActivities: () => set({ activities: [] }),
}));
