import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { toast } from "sonner";
import NProgress from "nprogress";
import { Save, Plus, X, Trash2 } from "lucide-react";

interface DailyMetric {
  id?: number;
  dataDate: string;
  forecastedFinish: string;
  plannedProgress: number;
  actualProgress: number;
  executedWorksValue: number;
  pqi: number;
  hsepi: number;
  safeManHours: number;
  averageManpower: number;
  isNew?: boolean;
  isModified?: boolean;
}

export default function UpdateDashboard() {
  console.log('🔥🔥🔥 UpdateDashboard component loaded - VERSION 5.0 with improved design 🔥🔥🔥');
  const [metrics, setMetrics] = useState<DailyMetric[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Refs for buttons
  const saveButtonRef = useRef<HTMLButtonElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  
  // Fetch all daily metrics
  const { data: dailyMetricsData } = trpc.dashboard.getAllDaily.useQuery();

  useEffect(() => {
    if (dailyMetricsData) {
      const formattedMetrics = dailyMetricsData.map((metric: any) => ({
        id: metric.id,
        dataDate: metric.dataDate,
        forecastedFinish: metric.forecastedFinish || "",
        plannedProgress: metric.plannedProgress || 0,
        actualProgress: metric.actualProgress || 0,
        executedWorksValue: metric.executedWorksValue || 0,
        pqi: metric.pqi || 0,
        hsepi: metric.hsepi || 0,
        safeManHours: metric.safeManHours || 0,
        averageManpower: metric.averageManpower || 0,
        isNew: false,
        isModified: false,
      }));
      setMetrics(formattedMetrics);
      setLoading(false);
    }
  }, [dailyMetricsData]);

  // Add new row
  const handleAddRow = () => {
    const newRow: DailyMetric = {
      dataDate: "",
      forecastedFinish: "",
      plannedProgress: 0,
      actualProgress: 0,
      executedWorksValue: 0,
      pqi: 0,
      hsepi: 0,
      safeManHours: 0,
      averageManpower: 0,
      isNew: true,
      isModified: false,
    };
    setMetrics([...metrics, newRow]);
  };

  // Update cell value
  const handleCellChange = (index: number, field: keyof DailyMetric, value: any) => {
    console.log('handleCellChange called:', { index, field, value });
    const updatedMetrics = [...metrics];
    const isNew = updatedMetrics[index].isNew || false;
    console.log('isNew:', isNew, 'will set isModified to:', !isNew);
    updatedMetrics[index] = {
      ...updatedMetrics[index],
      [field]: value,
      isModified: !isNew, // Mark as modified if not new
    };
    console.log('Updated metric:', updatedMetrics[index]);
    setMetrics(updatedMetrics);
  };

  // Delete mutation
  const deleteDailyMetrics = trpc.dashboard.deleteDaily.useMutation();

  // Delete row
  const handleDeleteRow = async (index: number) => {
    try {
      const metric = metrics[index];
      
      // If it's a new row (not saved yet), just remove from state
      if (!metric.id) {
        const updatedMetrics = metrics.filter((_, i) => i !== index);
        setMetrics(updatedMetrics);
        toast.success("Row removed");
        return;
      }
      
      // Confirm deletion
      if (!confirm(`Are you sure you want to delete the record for ${metric.dataDate}?`)) {
        return;
      }
      
      NProgress.start();
      
      // Delete from database
      await deleteDailyMetrics.mutateAsync(metric.id);
      
      // Remove from state
      const updatedMetrics = metrics.filter((_, i) => i !== index);
      setMetrics(updatedMetrics);
      
      toast.success("Record deleted successfully!");
      NProgress.done();
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete record");
      NProgress.done();
    }
  };

  // Save all changes
  const updateDailyMetrics = trpc.dashboard.updateDaily.useMutation();

  const [, setLocation] = useLocation();

  // Save single row
  const handleSaveSingle = async (index: number) => {
    try {
      NProgress.start();

      const metric = metrics[index];

      const payload = {
        dataDate: typeof metric.dataDate === 'string' ? metric.dataDate : new Date(metric.dataDate).toISOString().split('T')[0],
        forecastedFinish: typeof metric.forecastedFinish === 'string' ? metric.forecastedFinish : new Date(metric.forecastedFinish).toISOString().split('T')[0],
        plannedProgress: String(metric.plannedProgress),
        actualProgress: String(metric.actualProgress),
        executedWorksValue: String(metric.executedWorksValue),
        pqi: String(metric.pqi),
        hsepi: String(metric.hsepi),
        safeManHours: String(metric.safeManHours),
        averageManpower: String(metric.averageManpower),
      };

      // Use tRPC mutation
      await updateDailyMetrics.mutateAsync(payload);

      toast.success("Record saved successfully");

      // Mark as saved (not new, not modified)
      const updatedMetrics = [...metrics];
      updatedMetrics[index] = {
        ...updatedMetrics[index],
        isNew: false,
        isModified: false,
      };
      setMetrics(updatedMetrics);

      NProgress.done();
    } catch (error: any) {
      console.error("Save error:", error);
      toast.error(`Failed to save: ${error?.message || 'Unknown error'}`);
      NProgress.done();
    }
  };

  const handleAddNew = () => {
    console.log('handleAddNew called!');
    const newMetric = {
      dataDate: new Date().toISOString().split('T')[0],
      forecastedFinish: '2027-04-25',
      plannedProgress: '0',
      actualProgress: '0',
      executedWorksValue: '0',
      pqi: '0',
      hsepi: '0',
      safeManHours: '0',
      averageManpower: '0',
      isNew: true,
      isModified: false,
    };
    setMetrics([newMetric, ...metrics]);
    toast.success('New row added');
  };

  const handleCancel = () => {
    console.log('handleCancel called!');
    refetch();
    toast.info('Changes cancelled');
  };

  const handleSaveAll = async () => {
    console.log('handleSaveAll called!');
    console.log('All metrics:', metrics);
    try {
      NProgress.start();

      // Get only modified or new rows
      const rowsToSave = metrics.filter((metric) => metric.isNew || metric.isModified);
      console.log('Rows to save:', rowsToSave);

      if (rowsToSave.length === 0) {
      toast.info("No changes to save");
        NProgress.done();
        return;
      }

      // Save each row
      for (const metric of rowsToSave) {
        await updateDailyMetrics.mutateAsync({
          dataDate: metric.dataDate,
          forecastedFinish: metric.forecastedFinish,
          plannedProgress: String(metric.plannedProgress),
          actualProgress: String(metric.actualProgress),
          executedWorksValue: String(metric.executedWorksValue),
          pqi: String(metric.pqi),
          hsepi: String(metric.hsepi),
          safeManHours: String(metric.safeManHours),
          averageManpower: String(metric.averageManpower),
        });
      }

      toast.success(`${rowsToSave.length} record(s) saved successfully`);

      NProgress.done();
      setLocation("/");
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to save data");
      NProgress.done();
    }
  };

  // Attach event listeners using useEffect
  useEffect(() => {
    const saveButton = saveButtonRef.current;
    const addButton = addButtonRef.current;
    const cancelButton = cancelButtonRef.current;

    if (saveButton) {
      const saveHandler = () => {
        console.log('Save button clicked via addEventListener!');
        handleSaveAll();
      };
      saveButton.addEventListener('click', saveHandler);
      return () => saveButton.removeEventListener('click', saveHandler);
    }
  }, [metrics]); // Re-attach when metrics change

  useEffect(() => {
    const addButton = addButtonRef.current;
    if (addButton) {
      const addHandler = () => {
        console.log('Add button clicked via addEventListener!');
        handleAddRow();
      };
      addButton.addEventListener('click', addHandler);
      return () => addButton.removeEventListener('click', addHandler);
    }
  }, [metrics]);

  useEffect(() => {
    const cancelButton = cancelButtonRef.current;
    if (cancelButton) {
      const cancelHandler = () => {
        console.log('Cancel button clicked via addEventListener!');
        setLocation("/");
      };
      cancelButton.addEventListener('click', cancelHandler);
      return () => cancelButton.removeEventListener('click', cancelHandler);
    }
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900">
        <div className="text-lg text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 py-6">
      <div className="container mx-auto px-4">
        <Card className="bg-slate-900/50 border-slate-700/50 backdrop-blur-sm">
          <CardHeader className="border-b border-slate-700/50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl font-bold text-white">Update Daily Metrics</CardTitle>
              <div className="flex gap-2">
                <button
                  ref={addButtonRef}
                  onClick={handleAddNew}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  <Plus className="h-4 w-4" />
                  Add New Day
                </button>
                <button
                  ref={saveButtonRef}
                  type="button"
                  onClick={handleSaveAll}
                  disabled={updateDailyMetrics.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  <Save className="h-4 w-4" />
                  {updateDailyMetrics.isPending ? "Saving..." : "Save All Changes"}
                </button>
                <button
                  ref={cancelButtonRef}
                  onClick={handleCancel}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors font-medium"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-800/80 border-b border-slate-700">
                    <th className="px-2 py-2 text-left text-xs font-semibold text-slate-200 border-r border-slate-700">Data Date</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-slate-200 border-r border-slate-700">Forecasted Finish</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-slate-200 border-r border-slate-700">Planned Progress (%)</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-slate-200 border-r border-slate-700">Actual Progress (%)</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-slate-200 border-r border-slate-700">Executed Works Value</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-slate-200 border-r border-slate-700">PQI</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-slate-200 border-r border-slate-700">HSEPI</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-slate-200 border-r border-slate-700">Safe Man Hours</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-slate-200 border-r border-slate-700">Average Manpower</th>
                    <th className="px-2 py-2 text-center text-xs font-semibold text-slate-200">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.map((metric, index) => (
                    <tr
                      key={index}
                      className={`border-b border-slate-700/50 transition-colors ${
                        metric.isNew 
                          ? "bg-green-900/20 hover:bg-green-900/30" 
                          : metric.isModified 
                          ? "bg-yellow-900/20 hover:bg-yellow-900/30" 
                          : "hover:bg-slate-800/30"
                      }`}
                    >
                      <td className="px-2 py-1.5 border-r border-slate-700/50">
                        <input
                          type="date"
                          value={metric.dataDate}
                          onChange={(e) => handleCellChange(index, "dataDate", e.target.value)}
                          className="w-full px-2 py-1.5 text-sm bg-slate-800/50 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-700/50">
                        <input
                          type="date"
                          value={metric.forecastedFinish}
                          onChange={(e) => handleCellChange(index, "forecastedFinish", e.target.value)}
                          className="w-full px-2 py-1.5 text-sm bg-slate-800/50 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-700/50">
                        <input
                          type="number"
                          step="0.01"
                          value={metric.plannedProgress}
                          onChange={(e) => handleCellChange(index, "plannedProgress", parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-sm bg-slate-800/50 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-700/50">
                        <input
                          type="number"
                          step="0.01"
                          value={metric.actualProgress}
                          onChange={(e) => handleCellChange(index, "actualProgress", parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-sm bg-slate-800/50 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-700/50">
                        <input
                          type="number"
                          value={metric.executedWorksValue}
                          onChange={(e) => handleCellChange(index, "executedWorksValue", parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-sm bg-slate-800/50 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-700/50">
                        <input
                          type="number"
                          step="0.1"
                          value={metric.pqi}
                          onChange={(e) => handleCellChange(index, "pqi", parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-sm bg-slate-800/50 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-700/50">
                        <input
                          type="number"
                          step="0.1"
                          value={metric.hsepi}
                          onChange={(e) => handleCellChange(index, "hsepi", parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-sm bg-slate-800/50 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-700/50">
                        <input
                          type="number"
                          value={metric.safeManHours}
                          onChange={(e) => handleCellChange(index, "safeManHours", parseInt(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-sm bg-slate-800/50 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-700/50">
                        <input
                          type="number"
                          value={metric.averageManpower}
                          onChange={(e) => handleCellChange(index, "averageManpower", parseInt(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-sm bg-slate-800/50 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleSaveSingle(index)}
                            disabled={updateDailyMetrics.isPending}
                            className="p-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            title="Save this row"
                          >
                            <Save className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteRow(index)}
                            className="p-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                            title="Delete this row"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {metrics.length === 0 && (
              <div className="text-center py-12 text-slate-400">
                No data available. Click "Add New Day" to create a new record.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
