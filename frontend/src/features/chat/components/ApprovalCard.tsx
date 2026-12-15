import { ShieldAlert } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import type { ConnectorApprovalRequest } from '../../connectors/types/connector';

interface ApprovalCardProps {
  request: ConnectorApprovalRequest;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export function ApprovalCard({ request, onApprove, onReject }: ApprovalCardProps) {
  const isPending = request.status === 'pending';

  return (
    <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-3 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-foreground">{request.whatWillHappen}</p>
            <p className="text-muted-foreground mt-0.5">
              {request.applicationName} ({request.accountDisplayName}) → {request.targetOrRecipient}
            </p>
          </div>
        </div>
        <Badge variant={isPending ? 'warning' : 'outline'}>{request.status}</Badge>
      </div>

      <pre className="max-h-28 overflow-auto rounded-xl border border-border bg-background/80 p-2.5 font-mono text-[11px]">
        {JSON.stringify(request.proposedChanges, null, 2)}
      </pre>

      {isPending && (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => onReject(request.id)}>
            Reject
          </Button>
          <Button size="sm" onClick={() => onApprove(request.id)}>
            Approve Action
          </Button>
        </div>
      )}
    </div>
  );
}
