import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { CheckCircle, XCircle, Clock, Trash2 } from "lucide-react";
import { format } from "date-fns";

export default function RegistrationRequests() {
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "viewer">("viewer");
  const [rejectionReason, setRejectionReason] = useState("");

  const { data: requests, refetch } = trpc.registrationRequests.getAll.useQuery();

  const approveMutation = trpc.registrationRequests.approve.useMutation({
    onSuccess: () => {
      toast.success("Request approved and user account created!");
      setApproveDialogOpen(false);
      setUsername("");
      setPassword("");
      setRole("viewer");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to approve request");
    },
  });

  const rejectMutation = trpc.registrationRequests.reject.useMutation({
    onSuccess: () => {
      toast.success("Request rejected");
      setRejectDialogOpen(false);
      setRejectionReason("");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to reject request");
    },
  });

  const deleteMutation = trpc.registrationRequests.delete.useMutation({
    onSuccess: () => {
      toast.success("Request deleted");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete request");
    },
  });

  const handleApprove = (request: any) => {
    setSelectedRequest(request);
    // Auto-generate username from email
    const suggestedUsername = request.email.split("@")[0];
    setUsername(suggestedUsername);
    setApproveDialogOpen(true);
  };

  const handleReject = (request: any) => {
    setSelectedRequest(request);
    setRejectDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this request?")) {
      deleteMutation.mutate(id);
    }
  };

  const submitApproval = () => {
    if (!username || !password) {
      toast.error("Please provide username and password");
      return;
    }
    approveMutation.mutate({
      requestId: selectedRequest.id,
      username,
      password,
      role,
    });
  };

  const submitRejection = () => {
    rejectMutation.mutate({
      requestId: selectedRequest.id,
      reason: rejectionReason,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      case "approved":
        return (
          <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
            <CheckCircle className="w-3 h-3 mr-1" />
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Registration Requests</h1>
        <p className="text-muted-foreground">
          Review and manage user registration requests
        </p>
      </div>

      <div className="grid gap-4">
        {requests?.map((request: any) => (
          <Card key={request.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-xl">{request.fullName}</CardTitle>
                  <CardDescription>{request.email}</CardDescription>
                </div>
                {getStatusBadge(request.status)}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                {request.organization && (
                  <div>
                    <span className="font-semibold">Organization:</span> {request.organization}
                  </div>
                )}
                {request.position && (
                  <div>
                    <span className="font-semibold">Position:</span> {request.position}
                  </div>
                )}
                <div>
                  <span className="font-semibold">Submitted:</span>{" "}
                  {format(new Date(request.createdAt), "MMM dd, yyyy HH:mm")}
                </div>
              </div>

              {request.reason && (
                <div>
                  <span className="font-semibold text-sm">Reason:</span>
                  <p className="text-sm text-muted-foreground mt-1">{request.reason}</p>
                </div>
              )}

              {request.rejectionReason && (
                <div>
                  <span className="font-semibold text-sm text-red-500">Rejection Reason:</span>
                  <p className="text-sm text-red-400 mt-1">{request.rejectionReason}</p>
                </div>
              )}

              {request.status === "pending" && (
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleApprove(request)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                  <Button
                    onClick={() => handleReject(request)}
                    variant="destructive"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              )}

              {request.status !== "pending" && (
                <Button
                  onClick={() => handleDelete(request.id)}
                  variant="outline"
                  size="sm"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              )}
            </CardContent>
          </Card>
        ))}

        {requests?.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No registration requests found
            </CardContent>
          </Card>
        )}
      </div>

      {/* Approve Dialog */}
      <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Registration Request</DialogTitle>
            <DialogDescription>
              Create a user account for {selectedRequest?.fullName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Select value={role} onValueChange={(v: any) => setRole(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={submitApproval}
              disabled={approveMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              {approveMutation.isPending ? "Creating..." : "Approve & Create Account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Registration Request</DialogTitle>
            <DialogDescription>
              Reject the request from {selectedRequest?.fullName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Rejection Reason (Optional)</Label>
              <Textarea
                id="reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Provide a reason for rejection"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={submitRejection}
              disabled={rejectMutation.isPending}
              variant="destructive"
            >
              {rejectMutation.isPending ? "Rejecting..." : "Reject Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
