import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { ChatSpacePage } from '../features/chat/pages/ChatSpacePage';
import { useAuthStore } from '../stores/useAuthStore';

const AuthPage = lazy(() =>
  import('../pages/Auth/AuthPage').then((m) => ({
    default: m.AuthPage,
  }))
);

const WorkspacesPage = lazy(() =>
  import('../pages/Workspaces/WorkspacesPage').then((m) => ({
    default: m.WorkspacesPage,
  }))
);
const ConversationsPage = lazy(() =>
  import('../pages/Conversations/ConversationsPage').then((m) => ({
    default: m.ConversationsPage,
  }))
);
const AgentsPage = lazy(() =>
  import('../pages/Agents/AgentsPage').then((m) => ({ default: m.AgentsPage }))
);
const ConnectorsPage = lazy(() =>
  import('../features/connectors/pages/ConnectorsMarketplacePage').then((m) => ({
    default: m.ConnectorsMarketplacePage,
  }))
);
const WorkflowsPage = lazy(() =>
  import('../pages/Workflows/WorkflowsPage').then((m) => ({
    default: m.WorkflowsPage,
  }))
);
const ActivityLogsPage = lazy(() =>
  import('../pages/ActivityLogs/ActivityLogsPage').then((m) => ({
    default: m.ActivityLogsPage,
  }))
);
const SettingsPage = lazy(() =>
  import('../pages/Settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin mr-2" />
      <span className="text-sm">Loading view...</span>
    </div>
  );
}

function RequireAuth() {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();
  if (status === 'unauthenticated') {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }
  return <Outlet />;
}

function PublicAuthRoute() {
  const status = useAuthStore((s) => s.status);
  if (status !== 'unauthenticated') {
    return <Navigate to="/" replace />;
  }
  return <AuthPage />;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/auth" element={<PublicAuthRoute />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<ChatSpacePage />} />
            <Route path="/chat" element={<Navigate to="/" replace />} />
            <Route path="/workspaces" element={<WorkspacesPage key="workspaces" />} />
            <Route path="/projects" element={<WorkspacesPage key="projects" initialTab="projects" />} />
            <Route path="/conversations" element={<ConversationsPage />} />
            <Route path="/agents" element={<AgentsPage />} />
            <Route path="/caller" element={<Navigate to="/settings" replace />} />
            <Route path="/connectors" element={<ConnectorsPage />} />
            <Route path="/knowledge-base" element={<WorkspacesPage key="knowledge" initialTab="knowledge" />} />
            <Route path="/workflows" element={<WorkflowsPage />} />
            <Route path="/activity-logs" element={<ActivityLogsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
