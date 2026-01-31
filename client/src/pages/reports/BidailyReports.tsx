import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { FileText, Plus, Download, Trash2, Filter } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function BidailyReports() {
  const { user } = useAuth();
  const { data: reports, isLoading, refetch } = trpc.reports.getByType.useQuery("bidaily");
  const createReport = trpc.reports.create.useMutation();
  const deleteReport = trpc.reports.delete.useMutation();
  const uploadPdf = trpc.reports.uploadPdf.useMutation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [filterDate, setFilterDate] = useState("");

  const [formData, setFormData] = useState({
    reportDate: "",
    dayNumber: "",
    preparedBy: "",
    notes: "",
    pdfFile: null as File | null,
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, pdfFile: e.target.files[0] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let pdfUrl = "";
      let pdfKey = "";

      if (formData.pdfFile) {
        const reader = new FileReader();
        reader.readAsDataURL(formData.pdfFile);
        await new Promise((resolve) => {
          reader.onload = async () => {
            const base64 = reader.result?.toString().split(",")[1] || "";
            const result = await uploadPdf.mutateAsync({
              fileName: formData.pdfFile!.name,
              fileData: base64,
              contentType: formData.pdfFile!.type,
            });
            pdfUrl = result.url;
            pdfKey = result.key;
            resolve(null);
          };
        });
      }

      await createReport.mutateAsync({
        reportType: "bidaily",
        reportDate: formData.reportDate,
        dayNumber: formData.dayNumber ? Number(formData.dayNumber) : undefined,
        preparedBy: formData.preparedBy,
        pdfUrl,
        pdfKey,
        notes: formData.notes,
      });

      toast.success("Report created successfully");
      setIsDialogOpen(false);
      setFormData({ reportDate: "", dayNumber: "", preparedBy: "", notes: "", pdfFile: null });
      refetch();
    } catch (error) {
      toast.error("Failed to create report");
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this report?")) {
      try {
        await deleteReport.mutateAsync(id);
        toast.success("Report deleted successfully");
        refetch();
      } catch (error) {
        toast.error("Failed to delete report");
      }
    }
  };

  const filteredReports = reports?.filter((report) => {
    if (!filterDate) return true;
    const reportDate = report.reportDate instanceof Date ? report.reportDate.toISOString().split("T")[0] : report.reportDate;
    return reportDate === filterDate;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-muted-foreground">Loading reports...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <FileText className="h-8 w-8 text-primary" />
            Bidaily Reports
          </h1>
          <p className="text-muted-foreground">View and manage bidaily project reports</p>
        </div>
        <div className="flex gap-2">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-40"
              placeholder="Filter by date"
            />
          </div>
          {user?.role === "admin" && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Report
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Report</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="reportDate">Report Date</Label>
                    <Input
                      id="reportDate"
                      type="date"
                      value={formData.reportDate}
                      onChange={(e) => setFormData({ ...formData, reportDate: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="dayNumber">Day Number</Label>
                    <Input
                      id="dayNumber"
                      type="number"
                      value={formData.dayNumber}
                      onChange={(e) => setFormData({ ...formData, dayNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="preparedBy">Prepared By</Label>
                    <Input
                      id="preparedBy"
                      value={formData.preparedBy}
                      onChange={(e) => setFormData({ ...formData, preparedBy: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="pdfFile">PDF File</Label>
                    <Input id="pdfFile" type="file" accept=".pdf" onChange={handleFileChange} />
                  </div>
                  <div>
                    <Label htmlFor="notes">Notes</Label>
                    <Input
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createReport.isPending || uploadPdf.isPending}>
                      {createReport.isPending || uploadPdf.isPending ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Reports List</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Day Number</TableHead>
                <TableHead>Prepared By</TableHead>
                <TableHead>PDF</TableHead>
                <TableHead>Notes</TableHead>
                {user?.role === "admin" && <TableHead>Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReports && filteredReports.length > 0 ? (
                filteredReports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell>
                      {report.reportDate instanceof Date
                        ? report.reportDate.toLocaleDateString()
                        : report.reportDate}
                    </TableCell>
                    <TableCell>{report.dayNumber || "-"}</TableCell>
                    <TableCell>{report.preparedBy || "-"}</TableCell>
                    <TableCell>
                      {report.pdfUrl ? (
                        <a
                          href={report.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-1"
                        >
                          <Download className="h-4 w-4" />
                          View PDF
                        </a>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>{report.notes || "-"}</TableCell>
                    {user?.role === "admin" && (
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(report.id)}
                          disabled={deleteReport.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={user?.role === "admin" ? 6 : 5} className="text-center text-muted-foreground">
                    No reports found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
