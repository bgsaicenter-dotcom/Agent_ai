import { ShieldAlert } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import type { ConnectorApprovalRequest } from '../types/connector';

interface ApprovalConfirmDialogProps {
  request: ConnectorApprovalRequest | null;
  onClose: () => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export function ApprovalConfirmDialog({
  request,
  onClose,
  onApprove,
  onReject,
}: ApprovalConfirmDialogProps) {
  if (!request) return null;

  return (
    <Dialog
      open={Boolean(request)}
      onClose={onClose}
      title="Confirm Action"
      description="Review the exact details below before allowing the assistant to proceed."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4 text-xs">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-800 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">{request.whatWillHappen}</p>
            <p className="mt-0.5 text-[11px]">{request.expectedConsequences}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl border border-border p-3">
          <span className="text-muted-foreground">Application</span>
          <span className="font-medium">{request.applicationName}</span>
          <span className="text-muted-foreground">Account</span>
          <span className="font-medium">{request.accountDisplayName}</span>
          <span className="text-muted-foreground">Target</span>
          <span className="font-medium">{request.targetOrRecipient}</span>
          {request.deploymentMetadata && (
            <>
              <span className="text-muted-foreground">Project</span>
              <span className="font-medium">{request.deploymentMetadata.projectName}</span>
              <span className="text-muted-foreground">Environment</span>
              <span className="font-semibold uppercase">
                {request.deploymentMetadata.targetEnvironment}
              </span>
              {request.deploymentMetadata.branch && (
                <>
                  <span className="text-muted-foreground">Branch / Commit</span>
                  <span className="font-mono">
                    {request.deploymentMetadata.branch}
                    {request.deploymentMetadata.commitOrRelease
                      ? ` (${request.deploymentMetadata.commitOrRelease})`
                      : ''}
                  </span>
                </>
              )}
              {request.deploymentMetadata.potentialDowntime && (
                <>
                  <span className="text-muted-foreground">Potential Downtime</span>
                  <span>{request.deploymentMetadata.potentialDowntime}</span>
                </>
              )}
              {request.deploymentMetadata.rollbackAvailable !== undefined && (
                <>
                  <span className="text-muted-foreground">Rollback Available</span>
                  <span>{request.deploymentMetadata.rollbackAvailable ? 'Yes' : 'No'}</span>
                </>
              )}
            </>
          )}
        </div>

        <pre className="max-h-36 overflow-auto rounded-xl border border-border bg-muted/40 p-3 font-mono text-[11px]">
          {JSON.stringify(request.proposedChanges, null, 2)}
        </pre>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => {
              onReject(request.id);
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={() => {
              onApprove(request.id);
              onClose();
            }}
          >
            Approve
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
